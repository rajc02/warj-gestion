import { describe, expect, it } from "vitest";
import {
  aFechaIso,
  ayudaDiaDelMes,
  diaEfectivoDelMes,
  formatearFecha,
  formatearFechaHora,
  leerFechaIso,
  ultimoDiaDelMes,
} from "./fechas";

describe("leerFechaIso", () => {
  it("lee fechas válidas a medianoche UTC", () => {
    expect(leerFechaIso("2027-03-10")?.toISOString()).toBe("2027-03-10T00:00:00.000Z");
    expect(leerFechaIso("2028-02-29")?.toISOString()).toBe("2028-02-29T00:00:00.000Z");
  });

  it("rechaza fechas que no existen o mal escritas", () => {
    for (const mala of ["2027-02-29", "2027-02-31", "2027-13-01", "2027-00-10", "2027-3-10", "10/03/2027", "", "hola", "2027-03-10T00:00"]) {
      expect(leerFechaIso(mala), mala).toBeNull();
    }
  });
});

describe("formato", () => {
  it("ida y vuelta sin cambiar de día", () => {
    const f = leerFechaIso("2027-01-01")!;
    expect(aFechaIso(f)).toBe("2027-01-01");
    expect(formatearFecha(f)).toBe("01/01/2027");
  });
});

describe("último día del mes", () => {
  it("febrero depende del año bisiesto", () => {
    expect(ultimoDiaDelMes(2027, 2)).toBe(28);
    expect(ultimoDiaDelMes(2028, 2)).toBe(29);
    expect(ultimoDiaDelMes(2100, 2)).toBe(28); // siglo no bisiesto
    expect(ultimoDiaDelMes(2000, 2)).toBe(29);
  });

  it("meses de 30 y de 31 días, incluidos diciembre y enero", () => {
    expect([1, 3, 5, 7, 8, 10, 12].map((m) => ultimoDiaDelMes(2027, m))).toEqual([31, 31, 31, 31, 31, 31, 31]);
    expect([4, 6, 9, 11].map((m) => ultimoDiaDelMes(2027, m))).toEqual([30, 30, 30, 30]);
  });
});

describe("diaEfectivoDelMes", () => {
  it("usa el día pedido si el mes lo tiene", () => {
    expect(diaEfectivoDelMes(15, 2027, 2)).toBe(15);
    expect(diaEfectivoDelMes(31, 2027, 1)).toBe(31);
    expect(diaEfectivoDelMes(30, 2027, 4)).toBe(30);
  });

  it("si no lo tiene, usa el último día del mes", () => {
    expect(diaEfectivoDelMes(31, 2027, 2)).toBe(28);
    expect(diaEfectivoDelMes(30, 2028, 2)).toBe(29);
    expect(diaEfectivoDelMes(29, 2027, 2)).toBe(28);
    expect(diaEfectivoDelMes(29, 2028, 2)).toBe(29);
    expect(diaEfectivoDelMes(31, 2027, 4)).toBe(30);
    expect(diaEfectivoDelMes(31, 2027, 11)).toBe(30);
  });
});

describe("ayudaDiaDelMes", () => {
  it("solo aparece de 29 a 31", () => {
    expect(ayudaDiaDelMes(28)).toBeNull();
    expect(ayudaDiaDelMes(1)).toBeNull();
    expect(ayudaDiaDelMes(32)).toBeNull();
    expect(ayudaDiaDelMes(Number.NaN)).toBeNull();
    for (const d of [29, 30, 31]) {
      expect(ayudaDiaDelMes(d)).toBe(`En los meses que no tienen día ${d} (por ejemplo, febrero), se registra el último día del mes.`);
    }
  });
});

describe("formatearFechaHora", () => {
  it("usa la hora de Lima (UTC-5), no la del servidor", () => {
    expect(formatearFechaHora(new Date("2026-12-27T15:35:00Z"))).toBe("27/12/2026 10:35");
  });

  it("cruza el día: las 03:00 UTC son las 22:00 del día anterior en Lima", () => {
    expect(formatearFechaHora(new Date("2027-01-01T03:00:00Z"))).toBe("31/12/2026 22:00");
  });

  it("medianoche en Lima se escribe 00:00, no 24:00", () => {
    expect(formatearFechaHora(new Date("2027-01-01T05:00:00Z"))).toBe("01/01/2027 00:00");
  });
});
