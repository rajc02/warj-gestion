import { describe, expect, it } from "vitest";
import { errorDeContador } from "./contador";

describe("errorDeContador", () => {
  it("acepta enteros de 0 a 1000", () => {
    for (const t of ["0", "1", "120", " 999 ", "1000", "007"]) expect(errorDeContador(t), t).toBeNull();
  });
  it("rechaza vacío, decimales, negativos, texto y más de 1000", () => {
    for (const t of ["", " ", "1.5", "1,5", "-1", "abc", "12a", "1e3", "1001", "99999"]) expect(errorDeContador(t), t).not.toBeNull();
    expect(errorDeContador("1001")).toBe("El máximo del plan gratuito es 1,000");
  });
});
