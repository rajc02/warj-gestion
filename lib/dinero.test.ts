import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import {
  aMonto,
  calcularIgv,
  calcularTotales,
  desglosarGastoConIgv,
  formatearSoles,
  leerMonto,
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

describe("leerMonto", () => {
  const valor = (t: string) => {
    const r = leerMonto(t);
    return r.ok ? r.monto.toFixed(2) : `ERROR: ${r.mensaje}`;
  };

  it("lee montos simples, con decimales y con miles", () => {
    expect(valor("1250")).toBe("1250.00");
    expect(valor("1250.5")).toBe("1250.50");
    expect(valor("1250.50")).toBe("1250.50");
    expect(valor("1,250.50")).toBe("1250.50");
    expect(valor("1,234,567.89")).toBe("1234567.89");
    expect(valor("0")).toBe("0.00");
    expect(valor("0.05")).toBe("0.05");
    expect(valor("  300  ")).toBe("300.00");
  });

  it("acepta el prefijo S/ y los negativos", () => {
    expect(valor("S/ 1,250.50")).toBe("1250.50");
    expect(valor("s/1250")).toBe("1250.00");
    expect(valor("S/. 80")).toBe("80.00");
    expect(valor("-300")).toBe("-300.00");
    expect(valor("-S/ 1,000.10")).toBe("-1000.10");
  });

  it("no adivina la coma decimal", () => {
    expect(valor("1250,50")).toContain("Usa punto para los decimales");
    expect(valor("12,5")).toContain("Usa punto para los decimales");
  });

  it("rechaza más de 2 decimales en vez de redondear en silencio", () => {
    expect(valor("10.005")).toContain("máximo 2 decimales");
    expect(valor("1,000.999")).toContain("máximo 2 decimales");
  });

  it("rechaza lo que no es un monto", () => {
    for (const malo of ["", "   ", "-", "abc", "12abc", "1.2.3", "1,23,456", "1,2345", ".5", "5.", "--5", "1e5", "NaN", "Infinity"]) {
      expect(leerMonto(malo).ok, `"${malo}" debería rechazarse`).toBe(false);
    }
  });

  it("respeta el límite de Decimal(12,2)", () => {
    expect(valor("9,999,999,999.99")).toBe("9999999999.99");
    expect(valor("10,000,000,000")).toContain("demasiado grande");
    expect(valor("-10000000000")).toContain("demasiado grande");
  });
});

describe("formatearSoles", () => {
  it("separa miles y deja 2 decimales", () => {
    expect(formatearSoles("0")).toBe("S/ 0.00");
    expect(formatearSoles("5")).toBe("S/ 5.00");
    expect(formatearSoles("999.9")).toBe("S/ 999.90");
    expect(formatearSoles("1000")).toBe("S/ 1,000.00");
    expect(formatearSoles("1234567.891")).toBe("S/ 1,234,567.89");
  });

  it("pone el signo antes de S/ en los negativos y no muestra -0", () => {
    expect(formatearSoles("-1250.5")).toBe("-S/ 1,250.50");
    expect(formatearSoles("-0.004")).toBe("S/ 0.00");
  });

  it("redondea mitad hacia arriba", () => {
    expect(formatearSoles("0.125")).toBe("S/ 0.13");
    expect(formatearSoles("2.675")).toBe("S/ 2.68");
  });
});
