import { describe, expect, it } from "vitest";
import { aFechaIso, formatearFecha, leerFechaIso } from "./fechas";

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
