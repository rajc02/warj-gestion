import { describe, expect, it } from "vitest";
import {
  contrasenaSchema,
  hashearContrasena,
  verificarContrasena,
} from "./contrasena";

describe("contraseñas con argon2id", () => {
  it("el hash es argon2id con los parámetros fijados", async () => {
    const hash = await hashearContrasena("una-clave-segura-123");
    expect(hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
  });

  it("verifica la contraseña correcta y rechaza la incorrecta", async () => {
    const hash = await hashearContrasena("una-clave-segura-123");
    expect(await verificarContrasena(hash, "una-clave-segura-123")).toBe(true);
    expect(await verificarContrasena(hash, "una-clave-segura-124")).toBe(false);
    expect(await verificarContrasena(hash, "")).toBe(false);
  });

  it("no guarda la contraseña en claro y usa sal distinta cada vez", async () => {
    const a = await hashearContrasena("una-clave-segura-123");
    const b = await hashearContrasena("una-clave-segura-123");
    expect(a).not.toContain("una-clave-segura-123");
    expect(a).not.toBe(b);
  });

  it("un hash corrupto cuenta como contraseña incorrecta, sin lanzar error", async () => {
    expect(await verificarContrasena("no-es-un-hash", "cualquiera")).toBe(false);
    expect(await verificarContrasena("", "cualquiera")).toBe(false);
  });

  it("acepta contraseñas con tildes y emojis", async () => {
    const hash = await hashearContrasena("Contraseña-ñandú-🔒-2027");
    expect(await verificarContrasena(hash, "Contraseña-ñandú-🔒-2027")).toBe(true);
  });
});

describe("contrasenaSchema", () => {
  it("exige entre 10 y 128 caracteres", () => {
    expect(contrasenaSchema.safeParse("a".repeat(9)).success).toBe(false);
    expect(contrasenaSchema.safeParse("a".repeat(10)).success).toBe(true);
    expect(contrasenaSchema.safeParse("a".repeat(128)).success).toBe(true);
    expect(contrasenaSchema.safeParse("a".repeat(129)).success).toBe(false);
  });
});
