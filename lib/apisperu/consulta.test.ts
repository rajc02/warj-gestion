import { describe, expect, it } from "vitest";
import { armarDireccion, consultarDocumento, nombreDeDni } from "./consulta";

const TOKEN = "tok_secreto_ABC123xyz";
const json = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { "content-type": "application/json" } });
const con = (resp: () => Response | Promise<Response>) => (async () => resp()) as unknown as typeof fetch;

const RUC_OK = {
  ruc: "20556171123", razonSocial: "WARJ DISTRIBUIDORES S.A.C.", nombreComercial: "-", telefonos: [],
  estado: "ACTIVO", condicion: "HABIDO", direccion: "JR. LOS METALES 220", departamento: "JUNIN", provincia: "YAULI", distrito: "LA OROYA", ubigeo: "120801", capital: "-",
};

describe("consultarDocumento: éxito", () => {
  it("RUC: nombre, estado, condición y dirección armada", async () => {
    const r = await consultarDocumento({ tipo: "ruc", numero: "20556171123", token: TOKEN, buscar: con(() => json(RUC_OK)) });
    expect(r).toEqual({
      ok: true, tipo: "ruc",
      datos: { nombre: "WARJ DISTRIBUIDORES S.A.C.", direccion: "JR. LOS METALES 220 - LA OROYA - YAULI - JUNIN", estado: "ACTIVO", condicion: "HABIDO" },
    });
  });

  it("DNI: apellidos y nombres", async () => {
    const r = await consultarDocumento({
      tipo: "dni", numero: "45781236", token: TOKEN,
      buscar: con(() => json({ dni: "45781236", nombres: "JUAN CARLOS", apellidoPaterno: "QUISPE", apellidoMaterno: "MAMANI", codVerifica: "3" })),
    });
    expect(r).toEqual({ ok: true, tipo: "dni", datos: { nombre: "QUISPE MAMANI JUAN CARLOS" } });
  });

  it("pide la dirección correcta con el token en la cabecera (no en la URL), sin caché y con límite de tiempo", async () => {
    let url = "", init: RequestInit | undefined;
    await consultarDocumento({ tipo: "ruc", numero: "20556171123", token: " a b&c ", buscar: (async (u: string, i: RequestInit) => { url = u; init = i; return json(RUC_OK); }) as unknown as typeof fetch });
    expect(url).toBe("https://dniruc.apisperu.com/api/v1/ruc/20556171123");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer a b&c");
    expect(init?.cache).toBe("no-store");
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(init?.redirect).toBe("error");
  });

  it("un RUC no ACTIVO o no HABIDO se devuelve tal cual, para avisar", async () => {
    const r = await consultarDocumento({ tipo: "ruc", numero: "20556171123", token: TOKEN, buscar: con(() => json({ ...RUC_OK, estado: "BAJA DE OFICIO", condicion: "NO HABIDO" })) });
    expect(r).toMatchObject({ ok: true, datos: { estado: "BAJA DE OFICIO", condicion: "NO HABIDO" } });
  });
});

describe("consultarDocumento: fallas", () => {
  const falla = (r: Awaited<ReturnType<typeof consultarDocumento>>) => (r.ok ? "ok" : r.motivo);
  const pedir = (resp: () => Response | Promise<Response>, token: string | undefined = TOKEN) =>
    consultarDocumento({ tipo: "ruc", numero: "20556171123", token, buscar: con(resp) });

  it("sin token (o vacío) ni siquiera consulta", async () => {
    let llamadas = 0;
    for (const token of [undefined, "", "   "]) {
      const r = await consultarDocumento({ tipo: "ruc", numero: "20556171123", token, buscar: (async () => { llamadas++; return json({}); }) as unknown as typeof fetch });
      expect(falla(r)).toBe("sin_token");
    }
    expect(llamadas).toBe(0);
  });

  it("clasifica cada respuesta de error", async () => {
    expect(falla(await pedir(() => json({ message: "Unauthorized" }, 401)))).toBe("token_invalido");
    expect(falla(await pedir(() => json({}, 403)))).toBe("token_invalido");
    expect(falla(await pedir(() => json({}, 404)))).toBe("no_encontrado");
    expect(falla(await pedir(() => json({}, 429)))).toBe("limite");
    expect(falla(await pedir(() => json({}, 503)))).toBe("sin_conexion");
    expect(falla(await pedir(() => json({ success: false, message: "No se encontraron resultados" })))).toBe("no_encontrado");
    expect(falla(await pedir(() => json({ success: false, message: "Token inválido" })))).toBe("token_invalido");
    expect(falla(await pedir(() => json({ success: false, message: "Has excedido el límite de consultas" })))).toBe("limite");
  });

  it("respuestas raras no revientan", async () => {
    expect(falla(await pedir(() => new Response("<html>", { status: 200 })))).toBe("respuesta_invalida");
    expect(falla(await pedir(() => json([1, 2])))).toBe("respuesta_invalida");
    expect(falla(await pedir(() => json({ ruc: "1", razonSocial: "-" })))).toBe("no_encontrado");
    expect(falla(await pedir(() => json({ razonSocial: 5 })))).toBe("no_encontrado");
  });

  it("sin red o con tiempo agotado: sin_conexion", async () => {
    expect(falla(await pedir(() => { throw new TypeError("fetch failed"); }))).toBe("sin_conexion");
    const lenta = (async (_u: string, i: RequestInit) =>
      new Promise((_, rechazar) => i.signal?.addEventListener("abort", () => rechazar(new DOMException("timeout", "TimeoutError"))))) as unknown as typeof fetch;
    const r = await consultarDocumento({ tipo: "ruc", numero: "20556171123", token: TOKEN, buscar: lenta, tiempoMs: 30 });
    expect(falla(r)).toBe("sin_conexion");
  });

  it("el token nunca aparece en lo que se devuelve, ni aunque la red o la API lo traigan en el error", async () => {
    const casos: Array<() => Response | Promise<Response>> = [
      () => { throw new TypeError(`fetch failed https://dniruc.apisperu.com/api/v1/ruc/1?token=${TOKEN}`); },
      () => json({ success: false, message: `token ${TOKEN} inválido` }, 200),
      () => json({ message: `Unauthorized ${TOKEN}` }, 401),
      () => json({ success: false, message: `error en ?token=${TOKEN}` }),
    ];
    for (const c of casos) {
      const r = await pedir(c);
      expect(JSON.stringify(r)).not.toContain(TOKEN);
      expect(JSON.stringify(r)).not.toContain("token=");
    }
  });
});

describe("armarDireccion", () => {
  it("la dirección real de SUNAT ya trae el distrito, la provincia y el departamento: no se repiten", () => {
    const real = "CAL. 3 MZA. B LOTE. 14 A.V. LAS FLORES DE CARABAYLLO LIMA LIMA CARABAYLLO";
    expect(armarDireccion({ direccion: real, departamento: "LIMA", provincia: "LIMA", distrito: "CARABAYLLO" })).toBe(real);
  });
  it("une calle, distrito, provincia y departamento sin repetir", () => {
    expect(armarDireccion({ direccion: "AV. INDUSTRIAL 1450", distrito: "LOS OLIVOS", provincia: "LIMA", departamento: "LIMA" })).toBe("AV. INDUSTRIAL 1450 - LOS OLIVOS - LIMA");
  });
  it("no repite lo que la calle ya dice y quita los '-' de SUNAT", () => {
    expect(armarDireccion({ direccion: "JR. AMAZONAS 515 - CERCADO DE LIMA", distrito: "CERCADO DE LIMA", provincia: "LIMA", departamento: "LIMA" })).toBe("JR. AMAZONAS 515 - CERCADO DE LIMA");
    expect(armarDireccion({ direccion: "-", distrito: "-", provincia: "-", departamento: "-" })).toBe("");
    expect(armarDireccion({})).toBe("");
  });
});

describe("nombreDeDni", () => {
  it("omite las partes vacías", () => {
    expect(nombreDeDni({ nombres: "ANA", apellidoPaterno: "TORRES", apellidoMaterno: "" })).toBe("TORRES ANA");
    expect(nombreDeDni({})).toBe("");
  });
});
