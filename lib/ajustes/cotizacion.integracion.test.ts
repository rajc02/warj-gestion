import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { crearDbPrueba, limpiarBd } from "../../tests/ayudas-bd";
import {
  guardarNumeroInicial,
  guardarValoresCotizacion,
  obtenerAjustesCotizacion,
  valoresCotizacionSchema,
} from "./cotizacion";

const db = crearDbPrueba();
beforeEach(() => limpiarBd(db));
afterAll(() => db.$disconnect());

const crearEmpresa = () => db.empresa.create({ data: { ruc: "20556171123", razonSocial: "WARJ" } });
const parse = (extra: Record<string, string> = {}) =>
  valoresCotizacionSchema.parse({ entrega: "", formaPago: "", validezDias: "", observaciones: "", ...extra });

describe("valoresCotizacionSchema", () => {
  it("limpia espacios, normaliza saltos y convierte la validez", () => {
    expect(parse({ entrega: "  3 días ", formaPago: "50% adelanto", validezDias: " 15 ", observaciones: "a\r\nb " })).toEqual({
      entrega: "3 días",
      formaPago: "50% adelanto",
      validezDias: 15,
      observaciones: "a\nb",
    });
  });

  it("validez vacía significa sin validez (null)", () => {
    expect(parse().validezDias).toBeNull();
  });

  it("rechaza validez 0, negativa, decimal, texto o mayor de 365", () => {
    for (const v of ["0", "-5", "1.5", "abc", "366"]) {
      expect(valoresCotizacionSchema.safeParse({ entrega: "", formaPago: "", validezDias: v, observaciones: "" }).success, v).toBe(false);
    }
    expect(parse({ validezDias: "365" }).validezDias).toBe(365);
    expect(parse({ validezDias: "1" }).validezDias).toBe(1);
  });

  it("limita la longitud", () => {
    expect(valoresCotizacionSchema.safeParse({ entrega: "x".repeat(201), formaPago: "", validezDias: "", observaciones: "" }).success).toBe(false);
    expect(valoresCotizacionSchema.safeParse({ entrega: "", formaPago: "", validezDias: "", observaciones: "x".repeat(2001) }).success).toBe(false);
  });
});

describe("guardarValoresCotizacion", () => {
  it("guarda y se lee de vuelta, incluida la validez vacía", async () => {
    await crearEmpresa();
    await guardarValoresCotizacion(db, parse({ entrega: "Inmediata", formaPago: "Contado", validezDias: "30", observaciones: "Precios sin IGV" }));
    expect(await obtenerAjustesCotizacion(db)).toMatchObject({ entrega: "Inmediata", formaPago: "Contado", validezDias: 30, observaciones: "Precios sin IGV" });
    await guardarValoresCotizacion(db, parse());
    expect((await obtenerAjustesCotizacion(db)).validezDias).toBeNull();
  });

  it("sin datos de empresa explica qué falta", async () => {
    await expect(guardarValoresCotizacion(db, parse())).rejects.toThrow("Primero completa los datos de la empresa.");
  });

  it("no toca el número inicial", async () => {
    await crearEmpresa();
    await guardarNumeroInicial(db, { numero: "15", anio: 2027, mayorDelAnio: null });
    await guardarValoresCotizacion(db, parse({ entrega: "x" }));
    expect((await obtenerAjustesCotizacion(db)).numeroInicial).toBe(15);
  });
});

describe("guardarNumeroInicial", () => {
  it("sin cotizaciones en el año, lo cambia y guarda el año de arranque", async () => {
    await crearEmpresa();
    expect(await guardarNumeroInicial(db, { numero: " 15 ", anio: 2027, mayorDelAnio: null })).toBe(15);
    expect(await obtenerAjustesCotizacion(db)).toMatchObject({ numeroInicial: 15, anioInicial: 2027 });
  });

  it("en otro año el 15 ya no rige: se ve y se compara contra 1, y guardar fija el año nuevo", async () => {
    await crearEmpresa();
    await guardarNumeroInicial(db, { numero: "15", anio: 2027, mayorDelAnio: null });
    // En 2028 con cotizaciones, reenviar "1" (lo que se ve) no falla ni cambia nada.
    expect(await guardarNumeroInicial(db, { numero: "1", anio: 2028, mayorDelAnio: 3 })).toBe(1);
    expect(await obtenerAjustesCotizacion(db)).toMatchObject({ numeroInicial: 15, anioInicial: 2027 });
    // En 2028 sin cotizaciones se puede elegir otro, y el año de arranque pasa a 2028.
    await guardarNumeroInicial(db, { numero: "40", anio: 2028, mayorDelAnio: null });
    expect(await obtenerAjustesCotizacion(db)).toMatchObject({ numeroInicial: 40, anioInicial: 2028 });
  });

  it("explica el error bajo el campo y no guarda", async () => {
    await crearEmpresa();
    for (const numero of ["", "0", "1.5", "abc", "10000"]) {
      await expect(guardarNumeroInicial(db, { numero, anio: 2027, mayorDelAnio: null }), numero).rejects.toMatchObject({ campo: "numeroInicial" });
    }
    expect((await obtenerAjustesCotizacion(db)).numeroInicial).toBe(1);
  });

  it("con cotizaciones en el año rechaza un número menor o igual al mayor", async () => {
    await crearEmpresa();
    await expect(guardarNumeroInicial(db, { numero: "14", anio: 2027, mayorDelAnio: 14 })).rejects.toMatchObject({
      campo: "numeroInicial",
      message: "Ya existe la cotización 014-2027; el número inicial debe ser mayor",
    });
  });

  it("con cotizaciones en el año tampoco deja cambiarlo a uno mayor: está bloqueado", async () => {
    await crearEmpresa();
    await expect(guardarNumeroInicial(db, { numero: "50", anio: 2027, mayorDelAnio: 14 })).rejects.toMatchObject({
      message: "Ya hay cotizaciones en 2027; el número inicial ya no se puede cambiar.",
    });
    expect((await obtenerAjustesCotizacion(db)).numeroInicial).toBe(1);
  });

  it("con cotizaciones, reenviar el mismo valor no falla ni cambia nada", async () => {
    await crearEmpresa();
    expect(await guardarNumeroInicial(db, { numero: "1", anio: 2027, mayorDelAnio: 14 })).toBe(1);
  });
});
