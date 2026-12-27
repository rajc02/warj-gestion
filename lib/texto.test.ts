import { describe, expect, it } from "vitest";
import { nombrePropio, normalizarSaltos } from "./texto";

describe("normalizarSaltos", () => {
  it("convierte \\r\\n y \\r sueltos en \\n", () => {
    expect(normalizarSaltos("a\r\nb\rc\nd")).toBe("a\nb\nc\nd");
  });

  it("deja igual un texto sin saltos o que ya usa \\n", () => {
    expect(normalizarSaltos("hola")).toBe("hola");
    expect(normalizarSaltos("a\nb")).toBe("a\nb");
  });
});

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

  it("deja en minúscula de, del, la, las, los e y", () => {
    expect(nombrePropio("juan DE LA cruz")).toBe("Juan de la Cruz");
    expect(nombrePropio("MARÍA DEL CARMEN")).toBe("María del Carmen");
    expect(nombrePropio("ana de las mercedes")).toBe("Ana de las Mercedes");
    expect(nombrePropio("pedro de los santos")).toBe("Pedro de los Santos");
    expect(nombrePropio("rojas y asociados")).toBe("Rojas y Asociados");
  });

  it("capitaliza la partícula si es la primera palabra", () => {
    expect(nombrePropio("de la cruz juan")).toBe("De la Cruz Juan");
    expect(nombrePropio("DEL CASTILLO")).toBe("Del Castillo");
    expect(nombrePropio("y")).toBe("Y");
  });

  it("no toca palabras que solo contienen una partícula", () => {
    expect(nombrePropio("delia lara")).toBe("Delia Lara");
    expect(nombrePropio("lazo yañez")).toBe("Lazo Yañez");
  });

  it("no falla con un texto vacío", () => {
    expect(nombrePropio("")).toBe("");
    expect(nombrePropio("   ")).toBe("");
  });
});
