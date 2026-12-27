import { describe, expect, it } from "vitest";
import { erroresDeCambioContrasena } from "./contrasena-cambio";

const ok = { actual: "clave-vieja-1", nueva: "clave-nueva-2", repetir: "clave-nueva-2" };

describe("erroresDeCambioContrasena", () => {
  it("sin errores cuando todo está bien", () => {
    expect(erroresDeCambioContrasena(ok)).toEqual({});
  });

  it("pide cada campo", () => {
    expect(erroresDeCambioContrasena({ actual: "", nueva: "", repetir: "" })).toEqual({
      actual: "Escribe tu contraseña actual",
      nueva: "La contraseña debe tener al menos 10 caracteres",
      repetir: "Repite la contraseña nueva",
    });
  });

  it("el límite es 10 caracteres: 9 no, 10 sí", () => {
    expect(erroresDeCambioContrasena({ ...ok, nueva: "123456789", repetir: "123456789" }).nueva).toBeDefined();
    expect(erroresDeCambioContrasena({ ...ok, nueva: "1234567890", repetir: "1234567890" })).toEqual({});
  });

  it("máximo 128", () => {
    const larga = "x".repeat(129);
    expect(erroresDeCambioContrasena({ ...ok, nueva: larga, repetir: larga }).nueva).toBe("La contraseña no puede pasar de 128 caracteres");
    const justa = "x".repeat(128);
    expect(erroresDeCambioContrasena({ ...ok, nueva: justa, repetir: justa })).toEqual({});
  });

  it("la repetición debe coincidir (distingue mayúsculas y espacios)", () => {
    expect(erroresDeCambioContrasena({ ...ok, repetir: "Clave-nueva-2" }).repetir).toBe("Las contraseñas no coinciden");
    expect(erroresDeCambioContrasena({ ...ok, repetir: "clave-nueva-2 " }).repetir).toBe("Las contraseñas no coinciden");
  });

  it("la nueva debe ser distinta de la actual", () => {
    const igual = "clave-igual-123";
    expect(erroresDeCambioContrasena({ actual: igual, nueva: igual, repetir: igual }).nueva).toBe(
      "La contraseña nueva debe ser distinta de la actual",
    );
  });
});
