import { describe, expect, it } from "vitest";
import {
  esMes,
  etiquetaMes,
  mesActualEnLima,
  mesAnterior,
  mesSiguiente,
  resolverMes,
} from "./mes";

describe("esMes", () => {
  it("acepta año-mes y rechaza lo demás", () => {
    expect(esMes("2026-12")).toBe(true);
    expect(esMes("2027-01")).toBe(true);
    for (const malo of ["2026-13", "2026-00", "2026-1", "26-12", "2026/12", "", "2026-12-01", null, undefined, 202612]) {
      expect(esMes(malo)).toBe(false);
    }
  });
});

describe("mesActualEnLima", () => {
  it("usa el mes de Lima, no el de UTC", () => {
    // 02:00 UTC del 1 de enero aún es 31 de diciembre (21:00) en Lima.
    expect(mesActualEnLima(new Date("2027-01-01T02:00:00.000Z"))).toBe("2026-12");
    expect(mesActualEnLima(new Date("2027-01-01T05:00:00.000Z"))).toBe("2027-01");
  });
});

describe("mesAnterior y mesSiguiente", () => {
  it("avanzan y retroceden dentro del año", () => {
    expect(mesSiguiente("2026-06")).toBe("2026-07");
    expect(mesAnterior("2026-06")).toBe("2026-05");
  });

  it("cruzan el cambio de año", () => {
    expect(mesSiguiente("2026-12")).toBe("2027-01");
    expect(mesAnterior("2027-01")).toBe("2026-12");
  });
});

describe("etiquetaMes", () => {
  it("escribe el mes en español", () => {
    expect(etiquetaMes("2026-12")).toBe("Diciembre 2026");
    expect(etiquetaMes("2027-01")).toBe("Enero 2027");
    expect(etiquetaMes("2026-09")).toBe("Setiembre 2026");
  });
});

describe("resolverMes", () => {
  const ahora = new Date("2026-12-26T15:00:00.000Z");

  it("usa el mes de la dirección si es válido", () => {
    expect(resolverMes("2026-03", ahora)).toBe("2026-03");
    expect(resolverMes(["2026-03", "2026-04"], ahora)).toBe("2026-03");
  });

  it("cae en el mes actual si falta o es inválido", () => {
    expect(resolverMes(undefined, ahora)).toBe("2026-12");
    expect(resolverMes("hola", ahora)).toBe("2026-12");
    expect(resolverMes("2026-99", ahora)).toBe("2026-12");
  });
});
