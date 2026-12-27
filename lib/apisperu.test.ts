import { describe, expect, it } from "vitest";
import { estadoDelToken, nombreDelMes } from "./apisperu";

describe("estadoDelToken", () => {
  it("sin token o vacío: no configurado", () => {
    for (const t of [undefined, "", "   ", "\n"]) expect(estadoDelToken(t)).toEqual({ configurado: false, finales: null });
  });

  it("muestra solo los últimos 4 caracteres", () => {
    const r = estadoDelToken("eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.abcd1234");
    expect(r).toEqual({ configurado: true, finales: "1234" });
  });

  it("ignora espacios y saltos de línea alrededor", () => {
    expect(estadoDelToken("  token-largo-de-prueba-wxyz\n").finales).toBe("wxyz");
  });

  it("un token corto muestra menos, nunca más de la cuarta parte", () => {
    expect(estadoDelToken("abcdefghijklmnop").finales).toBe("mnop"); // 16 → 4
    expect(estadoDelToken("abcdefghijk").finales).toBe("jk"); // 11 → 2
    expect(estadoDelToken("abc")).toEqual({ configurado: true, finales: null }); // 3 → ninguno
  });
});

describe("nombreDelMes", () => {
  it("en minúscula y sin año, como en 'consultas en diciembre'", () => {
    expect(nombreDelMes("2026-12")).toBe("diciembre");
    expect(nombreDelMes("2027-01")).toBe("enero");
    expect(nombreDelMes("2026-09")).toBe("setiembre");
  });
});
