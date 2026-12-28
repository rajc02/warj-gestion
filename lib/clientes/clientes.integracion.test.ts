import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { crearDbPrueba, limpiarBd } from "../../tests/ayudas-bd";
import { buscarDocumento } from "./buscar-documento";
import {
  actualizarCliente,
  cambiarEstadoCliente,
  crearCliente,
  eliminarCliente,
  listarClientes,
  obtenerCliente,
} from "./clientes";
import { actualizarDireccion, agregarDireccion, marcarDireccionPrincipal, quitarDireccion } from "./direcciones";
import { direccionSchema, nuevoClienteSchema } from "./esquemas";

const db = crearDbPrueba();
beforeEach(() => limpiarBd(db));
afterAll(() => db.$disconnect());

const nuevo = (extra: Record<string, string> = {}) =>
  nuevoClienteSchema.parse({ documento: "20556171123", nombre: "WARJ SAC", contacto: "", telefono: "", email: "", estadoSunat: "", condicionSunat: "", direccionFiscal: "", ...extra });
const dir = (direccion: string, tipo: "fiscal" | "obra" | "otra" = "obra", principal = false) => direccionSchema.parse({ direccion, tipo, principal });
const direcciones = async (id: number) => (await obtenerCliente(db, id))!.direcciones.map((d) => `${d.tipo}${d.principal ? "*" : ""}:${d.direccion}`);

describe("crear cliente", () => {
  it("RUC con datos de SUNAT y dirección fiscal principal", async () => {
    const c = await crearCliente(db, nuevo({ estadoSunat: "ACTIVO", condicionSunat: "HABIDO", direccionFiscal: "AV. X 1 - LIMA" }));
    expect(c).toMatchObject({ tipoDoc: "ruc", numeroDoc: "20556171123", estadoSunat: "ACTIVO", condicionSunat: "HABIDO", activo: true });
    expect(await direcciones(c.id)).toEqual(["fiscal*:AV. X 1 - LIMA"]);
  });

  it("DNI: sin estado de SUNAT ni dirección fiscal aunque lleguen", async () => {
    const c = await crearCliente(db, nuevo({ documento: "45781236", estadoSunat: "ACTIVO", direccionFiscal: "AV. X 1" }));
    expect(c).toMatchObject({ tipoDoc: "dni", estadoSunat: "", condicionSunat: "" });
    expect(await direcciones(c.id)).toEqual([]);
  });

  it("un RUC escrito a mano, sin dirección, queda sin direcciones", async () => {
    const c = await crearCliente(db, nuevo());
    expect(await direcciones(c.id)).toEqual([]);
  });

  it("el documento no se repite, y el error cae en el campo documento", async () => {
    await crearCliente(db, nuevo());
    await expect(crearCliente(db, nuevo({ nombre: "Otro" }))).rejects.toMatchObject({ campo: "documento", message: "Ya existe un cliente con ese documento." });
    expect(await db.cliente.count()).toBe(1);
  });
});

describe("editar, estado y eliminar", () => {
  it("edita datos pero nunca el documento", async () => {
    const c = await crearCliente(db, nuevo());
    await actualizarCliente(db, c.id, { nombre: "WARJ DISTRIBUIDORES", contacto: "Ana", telefono: "999", email: "a@b.pe" });
    expect(await obtenerCliente(db, c.id)).toMatchObject({ nombre: "WARJ DISTRIBUIDORES", contacto: "Ana", tipoDoc: "ruc", numeroDoc: "20556171123" });
    await expect(actualizarCliente(db, 999, { nombre: "x", contacto: "", telefono: "", email: "" })).rejects.toThrow("El cliente no existe.");
  });

  it("desactiva y reactiva; la lista pone los activos primero, por nombre", async () => {
    const b = await crearCliente(db, nuevo({ documento: "20100070970", nombre: "Beta" }));
    await crearCliente(db, nuevo({ nombre: "Alfa" }));
    await crearCliente(db, nuevo({ documento: "45781236", nombre: "Cero" }));
    await cambiarEstadoCliente(db, b.id, false);
    expect((await listarClientes(db)).map((c) => c.nombre)).toEqual(["Alfa", "Cero", "Beta"]);
    await cambiarEstadoCliente(db, b.id, true);
    expect((await listarClientes(db)).map((c) => c.nombre)).toEqual(["Alfa", "Beta", "Cero"]);
  });

  it("elimina el cliente con sus direcciones", async () => {
    const c = await crearCliente(db, nuevo({ direccionFiscal: "AV. X 1" }));
    await eliminarCliente(db, c.id);
    expect(await db.cliente.count()).toBe(0);
    expect(await db.direccionCliente.count()).toBe(0);
    await expect(eliminarCliente(db, c.id)).rejects.toThrow("El cliente no existe.");
  });
});

describe("direcciones", () => {
  it("la primera que se agrega es la principal, sea del tipo que sea", async () => {
    const c = await crearCliente(db, nuevo({ documento: "45781236" }));
    await agregarDireccion(db, c.id, dir("OBRA 1"));
    await agregarDireccion(db, c.id, dir("OBRA 2"));
    expect(await direcciones(c.id)).toEqual(["obra*:OBRA 1", "obra:OBRA 2"]);
  });

  it("agregar con 'principal' quita la marca a la anterior", async () => {
    const c = await crearCliente(db, nuevo({ direccionFiscal: "FISCAL" }));
    await agregarDireccion(db, c.id, dir("OBRA 1", "obra", true));
    expect(await direcciones(c.id)).toEqual(["fiscal:FISCAL", "obra*:OBRA 1"]);
  });

  it("lista la fiscal primero aunque se agregue después", async () => {
    const c = await crearCliente(db, nuevo());
    await agregarDireccion(db, c.id, dir("OBRA 1"));
    await agregarDireccion(db, c.id, dir("FISCAL", "fiscal"));
    expect((await direcciones(c.id))[0]).toBe("fiscal:FISCAL");
  });

  it("un DNI no puede tener fiscal; un RUC solo una", async () => {
    const dni = await crearCliente(db, nuevo({ documento: "45781236" }));
    await expect(agregarDireccion(db, dni.id, dir("X", "fiscal"))).rejects.toMatchObject({ campo: "tipo", message: "Un cliente con DNI no tiene dirección fiscal." });
    const ruc = await crearCliente(db, nuevo({ direccionFiscal: "FISCAL" }));
    await expect(agregarDireccion(db, ruc.id, dir("OTRA FISCAL", "fiscal"))).rejects.toMatchObject({ campo: "tipo", message: "Este cliente ya tiene una dirección fiscal." });
  });

  it("no repite la misma dirección (sin importar mayúsculas), pero otro cliente sí puede tenerla", async () => {
    const a = await crearCliente(db, nuevo());
    const b = await crearCliente(db, nuevo({ documento: "20100070970" }));
    await agregarDireccion(db, a.id, dir("Av. Sur 5"));
    await expect(agregarDireccion(db, a.id, dir("AV. SUR 5", "otra"))).rejects.toMatchObject({ campo: "direccion" });
    await expect(agregarDireccion(db, b.id, dir("AV. SUR 5"))).resolves.toBeTruthy();
  });

  it("edita una dirección; cambiar a fiscal falla si ya hay otra fiscal; no choca consigo misma", async () => {
    const c = await crearCliente(db, nuevo({ direccionFiscal: "FISCAL" }));
    const obra = await agregarDireccion(db, c.id, dir("OBRA 1"));
    const fiscal = (await obtenerCliente(db, c.id))!.direcciones[0];
    await expect(actualizarDireccion(db, c.id, obra.id, dir("OBRA 1", "fiscal"))).rejects.toMatchObject({ campo: "tipo" });
    await actualizarDireccion(db, c.id, fiscal.id, dir("FISCAL NUEVA", "fiscal", true)); // misma, editada
    await actualizarDireccion(db, c.id, obra.id, dir("OBRA UNO", "otra"));
    expect(await direcciones(c.id)).toEqual(["fiscal*:FISCAL NUEVA", "otra:OBRA UNO"]);
  });

  it("no se puede quitar la marca de principal sin marcar otra; marcarla pasa la marca", async () => {
    const c = await crearCliente(db, nuevo({ direccionFiscal: "FISCAL" }));
    const obra = await agregarDireccion(db, c.id, dir("OBRA 1"));
    const fiscal = (await obtenerCliente(db, c.id))!.direcciones[0];
    await expect(actualizarDireccion(db, c.id, fiscal.id, dir("FISCAL", "fiscal", false))).rejects.toMatchObject({ campo: "principal" });
    await marcarDireccionPrincipal(db, c.id, obra.id);
    expect(await direcciones(c.id)).toEqual(["fiscal:FISCAL", "obra*:OBRA 1"]);
  });

  it("al quitar la principal pasa a serlo la fiscal y, si no hay, la más antigua", async () => {
    const c = await crearCliente(db, nuevo({ direccionFiscal: "FISCAL" }));
    const o1 = await agregarDireccion(db, c.id, dir("OBRA 1", "obra", true));
    await agregarDireccion(db, c.id, dir("OBRA 2"));
    await quitarDireccion(db, c.id, o1.id);
    expect(await direcciones(c.id)).toEqual(["fiscal*:FISCAL", "obra:OBRA 2"]);
    const fiscal = (await obtenerCliente(db, c.id))!.direcciones[0];
    await quitarDireccion(db, c.id, fiscal.id);
    expect(await direcciones(c.id)).toEqual(["obra*:OBRA 2"]);
    const ultima = (await obtenerCliente(db, c.id))!.direcciones[0];
    await quitarDireccion(db, c.id, ultima.id);
    expect(await direcciones(c.id)).toEqual([]);
  });

  it("no toca direcciones de otro cliente", async () => {
    const a = await crearCliente(db, nuevo({ direccionFiscal: "A" }));
    const b = await crearCliente(db, nuevo({ documento: "20100070970", direccionFiscal: "B" }));
    const deB = (await obtenerCliente(db, b.id))!.direcciones[0];
    await expect(quitarDireccion(db, a.id, deB.id)).rejects.toThrow("La dirección no existe.");
    await expect(actualizarDireccion(db, a.id, deB.id, dir("X"))).rejects.toThrow("La dirección no existe.");
    await expect(marcarDireccionPrincipal(db, a.id, deB.id)).rejects.toThrow("La dirección no existe.");
    expect(await direcciones(b.id)).toEqual(["fiscal*:B"]);
  });
});

describe("buscarDocumento", () => {
  const respuestaRuc = (extra: Record<string, unknown> = {}) =>
    (async () => new Response(JSON.stringify({ razonSocial: "MINERA CERRO AZUL S.A.C.", estado: "ACTIVO", condicion: "HABIDO", direccion: "JR. LOS METALES 220", distrito: "LA OROYA", provincia: "YAULI", departamento: "JUNIN", ...extra }))) as unknown as typeof fetch;
  const buscar = (texto: string, f?: typeof fetch, token: string | undefined = "tok") => buscarDocumento(db, texto, { token, buscar: f });

  it("documento inválido: lo explica y no consulta", async () => {
    let llamadas = 0;
    const f = (async () => { llamadas++; return respuestaRuc()(""); }) as unknown as typeof fetch;
    expect(await buscar("20556171124", f)).toMatchObject({ tipo: "invalido" });
    expect(await buscar("123", f)).toMatchObject({ tipo: "invalido" });
    expect(llamadas).toBe(0);
    expect(await db.consultaApisperu.count()).toBe(0);
  });

  it("cliente existente: abre su ficha y NO consulta ni gasta una consulta", async () => {
    const c = await crearCliente(db, nuevo({ nombre: "WARJ" }));
    let llamadas = 0;
    const f = (async () => { llamadas++; return respuestaRuc()(""); }) as unknown as typeof fetch;
    expect(await buscar("20556171123", f)).toEqual({ tipo: "existente", clienteId: c.id, nombre: "WARJ", activo: true });
    expect(llamadas).toBe(0);
    expect(await db.consultaApisperu.count()).toBe(0);
    await cambiarEstadoCliente(db, c.id, false);
    expect(await buscar("20556171123", f)).toMatchObject({ tipo: "existente", activo: false });
  });

  it("cliente nuevo: propone los datos de SUNAT, con la dirección armada", async () => {
    expect(await buscar("20556171123", respuestaRuc())).toEqual({
      tipo: "propuesta", documento: { tipo: "ruc", numero: "20556171123" }, nombre: "MINERA CERRO AZUL S.A.C.",
      direccionFiscal: "JR. LOS METALES 220 - LA OROYA - YAULI - JUNIN", estadoSunat: "ACTIVO", condicionSunat: "HABIDO", aviso: null,
    });
    expect(await db.consultaApisperu.count()).toBe(1);
  });

  it("RUC no habido: propone igual, con aviso", async () => {
    const r = await buscar("20556171123", respuestaRuc({ condicion: "NO HABIDO" }));
    expect(r).toMatchObject({ tipo: "propuesta", aviso: "SUNAT lo registra como NO HABIDO. Puedes guardarlo igual." });
  });

  it("DNI: nombre como apellidos y nombres, sin dirección", async () => {
    const f = (async () => new Response(JSON.stringify({ dni: "45781236", nombres: "JUAN CARLOS", apellidoPaterno: "QUISPE", apellidoMaterno: "MAMANI" }))) as unknown as typeof fetch;
    expect(await buscar("45781236", f)).toMatchObject({ tipo: "propuesta", nombre: "QUISPE MAMANI JUAN CARLOS", direccionFiscal: "", estadoSunat: "" });
  });

  it("sin token, sin resultado o sin internet: pasa a escribir a mano, con el motivo", async () => {
    expect(await buscar("20556171123", undefined, undefined)).toMatchObject({ tipo: "manual", documento: { tipo: "ruc", numero: "20556171123" } });
    const noHay = (async () => new Response(JSON.stringify({ success: false, message: "No se encontraron resultados" }))) as unknown as typeof fetch;
    const r = await buscar("20556171123", noHay);
    expect(r).toMatchObject({ tipo: "manual" });
    if (r.tipo === "manual") expect(r.mensaje).toBe("No se encontraron datos para ese documento. Escribe los datos a mano.");
    const caida = (async () => { throw new TypeError("fetch failed"); }) as unknown as typeof fetch;
    expect(await buscar("20556171123", caida)).toMatchObject({ tipo: "manual" });
  });
});
