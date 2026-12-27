import { describe, expect, it } from "vitest";
import { nombrePropio } from "./texto";

describe("nombrePropio", () => {
  it("pone mayúscula inicial en cada palabra", () => {
    expect(nombrePropio("jorge rojas")).toBe("Jorge Rojas");
  });

  it("corrige nombres escritos todo en mayúsculas o mezclados", () => {
    expect(nombrePropio("JORGE ROJAS")).toBe("Jorge Rojas");
    expect(nombrePropio("jORGE rOJAS")).toBe("Jorge Rojas");
  });

  it("respeta tildes y eñes", () => {
    expect(nombrePropio("MARÍA ÑAÑEZ")).toBe("María Ñañez");
    expect(nombrePropio("óscar ibáñez")).toBe("Óscar Ibáñez");
  });

  it("capitaliza después de guion y apóstrofo", () => {
    expect(nombrePropio("maría-josé")).toBe("María-José");
    expect(nombrePropio("o'brien")).toBe("O'Brien");
  });

  it("ordena espacios sobrantes", () => {
    expect(nombrePropio("  jorge   rojas  ")).toBe("Jorge Rojas");
  });

  it("no falla con un texto vacío", () => {
    expect(nombrePropio("")).toBe("");
    expect(nombrePropio("   ")).toBe("");
  });
});
