import { describe, expect, it } from "vitest";
import { errorDeNumeroInicial, formatearNumeroCotizacion, numeroInicialVigente, resumirNumeracion } from "./numeracion";

describe("formatearNumeroCotizacion", () => {
  it("completa con ceros hasta 3 cifras y no recorta las más largas", () => {
    expect(formatearNumeroCotizacion(1, 2027)).toBe("001-2027");
    expect(formatearNumeroCotizacion(15, 2027)).toBe("015-2027");
    expect(formatearNumeroCotizacion(999, 2027)).toBe("999-2027");
    expect(formatearNumeroCotizacion(1000, 2027)).toBe("1000-2027");
  });
});

describe("resumirNumeracion", () => {
  it("sin cotizaciones en el año usa el número inicial y deja editar", () => {
    const r = resumirNumeracion({ anio: 2027, numeroInicial: 1, mayorDelAnio: null });
    expect(r).toMatchObject({ bloqueado: false, siguiente: 1, explicacion: null });
    expect(r.vistaPrevia).toBe("La próxima cotización será la N° 001-2027");
  });

  it("sin cotizaciones y con inicial 15, la próxima es la 015", () => {
    expect(resumirNumeracion({ anio: 2027, numeroInicial: 15, mayorDelAnio: null }).vistaPrevia).toBe(
      "La próxima cotización será la N° 015-2027",
    );
  });

  it("con cotizaciones bloquea y la siguiente es la mayor + 1, sin importar el inicial", () => {
    const r = resumirNumeracion({ anio: 2027, numeroInicial: 1, mayorDelAnio: 14 });
    expect(r).toMatchObject({ bloqueado: true, siguiente: 15 });
    expect(r.explicacion).toBe("Ya hay cotizaciones en 2027; la siguiente será la 015-2027.");
    expect(r.vistaPrevia).toBe("La próxima cotización será la N° 015-2027");
  });
});

describe("errorDeNumeroInicial", () => {
  it("acepta números enteros de 1 a 9999 si el año no tiene cotizaciones", () => {
    for (const t of ["1", "15", " 20 ", "9999", "007"]) expect(errorDeNumeroInicial(t, 2027, null), t).toBeNull();
  });

  it("rechaza vacío, decimales, texto, cero y negativos", () => {
    for (const t of ["", " ", "1.5", "1,5", "abc", "0", "-3", "1e3"]) expect(errorDeNumeroInicial(t, 2027, null), t).not.toBeNull();
  });

  it("rechaza más de 9999", () => {
    expect(errorDeNumeroInicial("10000", 2027, null)).toBe("El número inicial no puede pasar de 9999");
  });

  it("con cotizaciones, rechaza un número menor o igual al mayor que existe", () => {
    expect(errorDeNumeroInicial("14", 2027, 14)).toBe("Ya existe la cotización 014-2027; el número inicial debe ser mayor");
    expect(errorDeNumeroInicial("3", 2027, 14)).toContain("014-2027");
    expect(errorDeNumeroInicial("15", 2027, 14)).toBeNull();
  });
});

describe("numeroInicialVigente", () => {
  it("rige solo en el año de arranque; en otro año, 001", () => {
    expect(numeroInicialVigente(15, 2026, 2026)).toBe(15);
    expect(numeroInicialVigente(15, 2026, 2027)).toBe(1);
    expect(numeroInicialVigente(15, 2026, 2025)).toBe(1);
  });

  it("sin año de arranque guardado, empieza en 1 aunque haya un número", () => {
    expect(numeroInicialVigente(15, null, 2026)).toBe(1);
    expect(numeroInicialVigente(1, null, 2026)).toBe(1);
  });
});
