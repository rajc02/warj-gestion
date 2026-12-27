import { describe, expect, it } from "vitest";
import { esRucValido, normalizarRuc, rucSchema } from "./ruc";

describe("esRucValido", () => {
  it("acepta el RUC de WARJ", () => {
    expect(esRucValido("20556171123")).toBe(true);
  });

  it("acepta RUC reales de empresas", () => {
    expect(esRucValido("20131312955")).toBe(true); // SUNAT
    expect(esRucValido("20100047218")).toBe(true); // BCP
  });

  it("acepta RUC de persona natural y de otros prefijos", () => {
    expect(esRucValido("10456789019")).toBe(true);
    expect(esRucValido("15000000008")).toBe(true);
    expect(esRucValido("17000000001")).toBe(true);
  });

  it("convierte 10 en 0 y 11 en 1 en el dígito verificador", () => {
    expect(esRucValido("20100070970")).toBe(true); // 11 - resto = 10 → 0
    expect(esRucValido("20000000061")).toBe(true); // 11 - resto = 11 → 1
    expect(esRucValido("20100070971")).toBe(false);
    expect(esRucValido("20000000060")).toBe(false);
  });

  it("rechaza un dígito verificador equivocado", () => {
    for (let d = 0; d <= 9; d++) {
      expect(esRucValido(`2055617112${d}`)).toBe(d === 3);
    }
  });

  it("rechaza un RUC con otro dígito alterado", () => {
    expect(esRucValido("20556171223")).toBe(false);
    expect(esRucValido("20556171132")).toBe(false);
  });

  it("rechaza largos distintos de 11", () => {
    expect(esRucValido("2055617112")).toBe(false);
    expect(esRucValido("205561711233")).toBe(false);
    expect(esRucValido("")).toBe(false);
  });

  it("rechaza letras y símbolos", () => {
    expect(esRucValido("2055617112A")).toBe(false);
    expect(esRucValido("20556171.23")).toBe(false);
  });

  it("rechaza prefijos que SUNAT no usa aunque el dígito cuadre", () => {
    // 30000000007 y 00000000001 tienen el dígito verificador correcto, pero un prefijo que no existe.
    expect(esRucValido("30000000007")).toBe(false);
    expect(esRucValido("00000000001")).toBe(false);
  });

  it("ignora espacios y guiones al copiar", () => {
    expect(esRucValido(" 20556171123 ")).toBe(true);
    expect(esRucValido("20 5561 71123")).toBe(true);
    expect(esRucValido("20-55617112-3")).toBe(true);
  });
});

describe("normalizarRuc", () => {
  it("quita espacios y guiones", () => {
    expect(normalizarRuc(" 20-5561 71123 ")).toBe("20556171123");
  });
});

describe("rucSchema", () => {
  it("devuelve el RUC normalizado", () => {
    expect(rucSchema.parse(" 20556171123 ")).toBe("20556171123");
  });

  it("explica por qué falla", () => {
    const largo = rucSchema.safeParse("123");
    const digito = rucSchema.safeParse("20556171124");
    expect(largo.success).toBe(false);
    expect(digito.success).toBe(false);
    if (!largo.success) {
      expect(largo.error.issues[0].message).toBe("El RUC debe tener 11 dígitos");
    }
    if (!digito.success) {
      expect(digito.error.issues[0].message).toBe("El RUC no es válido");
    }
  });
});
