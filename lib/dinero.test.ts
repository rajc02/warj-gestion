import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import {
  aMonto,
  calcularIgv,
  calcularTotales,
  desglosarGastoConIgv,
  redondear,
} from "./dinero";

const texto = (m: { toFixed: (n: number) => string }) => m.toFixed(2);

describe("redondear", () => {
  it("redondea mitad hacia arriba, no al par más cercano", () => {
    expect(texto(redondear("0.005"))).toBe("0.01");
    expect(texto(redondear("0.015"))).toBe("0.02");
    expect(texto(redondear("0.025"))).toBe("0.03");
    expect(texto(redondear("2.675"))).toBe("2.68");
  });

  it("no redondea hacia arriba por debajo de la mitad", () => {
    expect(texto(redondear("0.004"))).toBe("0.00");
    expect(texto(redondear("1.2349"))).toBe("1.23");
  });

  it("no arrastra errores de coma flotante", () => {
    expect(texto(redondear(aMonto("0.1").plus("0.2")))).toBe("0.30");
  });

  it("rechaza valores que no son un número", () => {
    expect(() => redondear("abc")).toThrow();
    expect(() => redondear("Infinity")).toThrow();
    expect(() => redondear("")).toThrow();
  });
});

describe("calcularIgv", () => {
  it("calcula el 18% de montos exactos", () => {
    expect(texto(calcularIgv("100"))).toBe("18.00");
    expect(texto(calcularIgv("1000.00"))).toBe("180.00");
    expect(texto(calcularIgv("0"))).toBe("0.00");
  });

  it("redondea mitad hacia arriba cuando el IGV cae justo en medio céntimo", () => {
    // 0.25 * 0.18 = 0.045 → 0.05 (el redondeo al par daría 0.04)
    expect(texto(calcularIgv("0.25"))).toBe("0.05");
    // 0.75 * 0.18 = 0.135 → 0.14
    expect(texto(calcularIgv("0.75"))).toBe("0.14");
    // 1.25 * 0.18 = 0.225 → 0.23
    expect(texto(calcularIgv("1.25"))).toBe("0.23");
  });

  it("redondea hacia abajo y hacia arriba fuera del punto medio", () => {
    expect(texto(calcularIgv("0.02"))).toBe("0.00"); // 0.0036
    expect(texto(calcularIgv("0.03"))).toBe("0.01"); // 0.0054
    expect(texto(calcularIgv("33.33"))).toBe("6.00"); // 5.9994
    expect(texto(calcularIgv("5.55"))).toBe("1.00"); // 0.999
    expect(texto(calcularIgv("19.99"))).toBe("3.60"); // 3.5982
  });
});

describe("calcularTotales", () => {
  it("suma subtotal más IGV", () => {
    const t = calcularTotales("1000");
    expect(texto(t.subtotal)).toBe("1000.00");
    expect(texto(t.igv)).toBe("180.00");
    expect(texto(t.total)).toBe("1180.00");
  });

  it("el total usa el IGV ya redondeado", () => {
    const t = calcularTotales("0.25");
    expect(texto(t.igv)).toBe("0.05");
    expect(texto(t.total)).toBe("0.30");
  });

  it("redondea un subtotal con más de dos decimales antes de calcular", () => {
    const t = calcularTotales("10.005");
    expect(texto(t.subtotal)).toBe("10.01");
    expect(texto(t.igv)).toBe("1.80"); // 10.01 * 0.18 = 1.8018
    expect(texto(t.total)).toBe("11.81");
  });

  it("subtotal, IGV y total siempre cuadran al céntimo", () => {
    for (let centimos = 0; centimos <= 20000; centimos++) {
      const t = calcularTotales(new Decimal(centimos).div(100));
      expect(t.subtotal.plus(t.igv).equals(t.total)).toBe(true);
    }
  });
});

describe("desglosarGastoConIgv", () => {
  it("separa un total que ya incluye IGV", () => {
    const g = desglosarGastoConIgv("118");
    expect(texto(g.base)).toBe("100.00");
    expect(texto(g.igv)).toBe("18.00");
    expect(texto(g.total)).toBe("118.00");
  });

  it("redondea la base y deja el resto en el IGV", () => {
    // 100 / 1.18 = 84.7457… → 84.75; igv = 100 - 84.75
    const g = desglosarGastoConIgv("100");
    expect(texto(g.base)).toBe("84.75");
    expect(texto(g.igv)).toBe("15.25");
    expect(texto(g.total)).toBe("100.00");
  });

  it("maneja montos chicos", () => {
    // 0.01 / 1.18 = 0.0084 → 0.01; igv = 0.00
    const chico = desglosarGastoConIgv("0.01");
    expect(texto(chico.base)).toBe("0.01");
    expect(texto(chico.igv)).toBe("0.00");
    // 0.59 / 1.18 = 0.5 exacto
    const medio = desglosarGastoConIgv("0.59");
    expect(texto(medio.base)).toBe("0.50");
    expect(texto(medio.igv)).toBe("0.09");
  });

  it("conserva el total pagado y base + IGV lo reconstruye exacto", () => {
    for (let centimos = 0; centimos <= 20000; centimos++) {
      const total = new Decimal(centimos).div(100);
      const g = desglosarGastoConIgv(total);
      expect(g.total.equals(total)).toBe(true);
      expect(g.base.plus(g.igv).equals(total)).toBe(true);
      expect(g.igv.gte(0)).toBe(true);
    }
  });
});
