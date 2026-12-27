import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { crearDbPrueba, limpiarBd } from "../../tests/ayudas-bd";
import {
  MAX_IMAGEN_BYTES,
  detectarTipoImagen,
  eliminarImagen,
  estadoImagenes,
  guardarEmpresa,
  guardarImagen,
  obtenerEmpresa,
  obtenerImagen,
} from "./empresa";
import { ErrorAjustes } from "./comun";

const db = crearDbPrueba();
beforeEach(() => limpiarBd(db));
afterAll(() => db.$disconnect());

const DATOS = {
  ruc: "20556171123",
  razonSocial: "WARJ DISTRIBUIDORES S.A.C.",
  direccion: "Av. Ejemplo 123, Lima",
  telefono: "999 111 222 / 01 555 0000",
  cuentasTextoPdf: "BCP Cta. Cte. soles: 193-0000000-0-00\nCCI: 002-193-000000000000-00",
};

const PNG = Uint8Array.from(
  atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="),
  (c) => c.charCodeAt(0),
);
const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);

describe("guardarEmpresa", () => {
  it("crea la fila de empresa la primera vez", async () => {
    await guardarEmpresa(db, DATOS);
    expect(await db.empresa.count()).toBe(1);
    expect(await obtenerEmpresa(db)).toMatchObject(DATOS);
  });

  it("actualiza la misma fila en vez de crear otra, y conserva los ajustes de cotización", async () => {
    await guardarEmpresa(db, DATOS);
    await db.empresa.updateMany({ data: { cotizacionNumeroInicial: 119 } });
    await guardarEmpresa(db, { ...DATOS, telefono: "999 000 000" });
    expect(await db.empresa.count()).toBe(1);
    expect(await obtenerEmpresa(db)).toMatchObject({ telefono: "999 000 000", cotizacionNumeroInicial: 119 });
  });

  it("limpia espacios y normaliza el RUC", async () => {
    await guardarEmpresa(db, { ...DATOS, ruc: " 20-5561 71123 ", razonSocial: "  WARJ  " });
    expect(await obtenerEmpresa(db)).toMatchObject({ ruc: "20556171123", razonSocial: "WARJ" });
  });

  it("rechaza un RUC inválido y una razón social vacía, sin guardar nada", async () => {
    await expect(guardarEmpresa(db, { ...DATOS, ruc: "20556171124" })).rejects.toThrow();
    await expect(guardarEmpresa(db, { ...DATOS, razonSocial: "   " })).rejects.toThrow();
    expect(await db.empresa.count()).toBe(0);
  });

  it("acepta dirección, teléfonos y cuentas vacíos", async () => {
    await guardarEmpresa(db, { ...DATOS, direccion: "", telefono: "", cuentasTextoPdf: "" });
    expect(await obtenerEmpresa(db)).toMatchObject({ direccion: "", telefono: "", cuentasTextoPdf: "" });
  });

  it("guarda los saltos de línea del navegador (\\r\\n) como \\n", async () => {
    await guardarEmpresa(db, { ...DATOS, cuentasTextoPdf: "A\r\nB" });
    expect((await obtenerEmpresa(db))?.cuentasTextoPdf).toBe("A\nB");
  });

  it("respeta los saltos de línea del texto de cuentas", async () => {
    await guardarEmpresa(db, DATOS);
    expect((await obtenerEmpresa(db))?.cuentasTextoPdf.split("\n")).toHaveLength(2);
  });
});

describe("detectarTipoImagen", () => {
  it("reconoce PNG y JPEG por su contenido", () => {
    expect(detectarTipoImagen(PNG)).toBe("image/png");
    expect(detectarTipoImagen(JPEG)).toBe("image/jpeg");
  });

  it("rechaza texto, PDF, GIF, WebP y SVG aunque cambien de nombre", () => {
    const texto = (s: string) => new TextEncoder().encode(s);
    expect(detectarTipoImagen(texto("hola"))).toBeNull();
    expect(detectarTipoImagen(texto("%PDF-1.7"))).toBeNull();
    expect(detectarTipoImagen(texto("GIF89a"))).toBeNull();
    expect(detectarTipoImagen(texto("<svg xmlns='http://www.w3.org/2000/svg'><script/></svg>"))).toBeNull();
    expect(detectarTipoImagen(texto("RIFF\0\0\0\0WEBPVP8 "))).toBeNull();
    expect(detectarTipoImagen(new Uint8Array(0))).toBeNull();
  });
});

describe("imágenes de logo y firma", () => {
  it("guarda un PNG y un JPG, uno por tipo", async () => {
    await guardarImagen(db, "logo", PNG);
    await guardarImagen(db, "firma", JPEG);
    expect((await obtenerImagen(db, "logo"))?.mime).toBe("image/png");
    expect((await obtenerImagen(db, "firma"))?.mime).toBe("image/jpeg");
  });

  it("devuelve los mismos bytes que se subieron", async () => {
    await guardarImagen(db, "logo", PNG);
    const guardada = await obtenerImagen(db, "logo");
    expect(Array.from(guardada!.contenido)).toEqual(Array.from(PNG));
  });

  it("reemplazar deja una sola fila por tipo", async () => {
    await guardarImagen(db, "logo", PNG);
    await guardarImagen(db, "logo", JPEG);
    expect(await db.empresaImagen.count()).toBe(1);
    expect((await obtenerImagen(db, "logo"))?.mime).toBe("image/jpeg");
  });

  it("acepta exactamente 1 MB y rechaza un byte más", async () => {
    const justo = new Uint8Array(MAX_IMAGEN_BYTES);
    justo.set(PNG);
    await guardarImagen(db, "logo", justo);

    const pasado = new Uint8Array(MAX_IMAGEN_BYTES + 1);
    pasado.set(PNG);
    await expect(guardarImagen(db, "firma", pasado)).rejects.toThrow("más de 1 MB");
    expect(await obtenerImagen(db, "firma")).toBeNull();
  });

  it("rechaza archivos que no son PNG ni JPG, y los vacíos, con un mensaje claro", async () => {
    await expect(guardarImagen(db, "logo", new TextEncoder().encode("hola"))).rejects.toThrow(
      "Solo se aceptan imágenes PNG o JPG.",
    );
    await expect(guardarImagen(db, "logo", new Uint8Array(0))).rejects.toBeInstanceOf(ErrorAjustes);
    expect(await db.empresaImagen.count()).toBe(0);
  });

  it("un rechazo no borra la imagen anterior", async () => {
    await guardarImagen(db, "logo", PNG);
    await expect(guardarImagen(db, "logo", new TextEncoder().encode("hola"))).rejects.toThrow();
    expect((await obtenerImagen(db, "logo"))?.mime).toBe("image/png");
  });

  it("eliminar quita solo el tipo indicado", async () => {
    await guardarImagen(db, "logo", PNG);
    await guardarImagen(db, "firma", JPEG);
    await eliminarImagen(db, "logo");
    expect(await obtenerImagen(db, "logo")).toBeNull();
    expect(await obtenerImagen(db, "firma")).not.toBeNull();
    await eliminarImagen(db, "logo"); // repetir no falla
  });

  it("el estado no trae los bytes", async () => {
    await guardarImagen(db, "logo", PNG);
    const [estado] = await estadoImagenes(db);
    expect(estado).toEqual({ tipo: "logo", mime: "image/png", actualizadoEn: expect.any(Date) });
    expect(estado).not.toHaveProperty("contenido");
  });
});
