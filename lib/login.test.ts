import { describe, expect, it } from "vitest";
import { loginSchema, mensajeBloqueo } from "./login";

describe("loginSchema", () => {
  const ok = { ruc: "20556171123", contrasena: "x", recordar: false };

  it("acepta datos válidos y limpia el RUC", () => {
    const r = loginSchema.parse({ ...ok, ruc: " 20 5561 71123 " });
    expect(r.ruc).toBe("20556171123");
  });

  it("pide la contraseña", () => {
    const r = loginSchema.safeParse({ ...ok, contrasena: "" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toBe("Escribe tu contraseña");
  });

  it("rechaza contraseñas gigantes antes de llegar a argon2", () => {
    expect(loginSchema.safeParse({ ...ok, contrasena: "a".repeat(129) }).success).toBe(false);
    expect(loginSchema.safeParse({ ...ok, contrasena: "a".repeat(128) }).success).toBe(true);
  });

  it("rechaza un RUC inválido", () => {
    expect(loginSchema.safeParse({ ...ok, ruc: "20556171124" }).success).toBe(false);
    expect(loginSchema.safeParse({ ...ok, ruc: "" }).success).toBe(false);
  });
});

describe("mensajeBloqueo", () => {
  const ahora = new Date("2027-03-10T15:00:00.000Z");
  const en = (ms: number) => new Date(ahora.getTime() + ms);

  it("redondea los minutos hacia arriba", () => {
    expect(mensajeBloqueo(en(15 * 60_000), ahora)).toContain("15 minutos");
    expect(mensajeBloqueo(en(14 * 60_000 + 1), ahora)).toContain("15 minutos");
    expect(mensajeBloqueo(en(61_000), ahora)).toContain("2 minutos");
  });

  it("usa singular a partir del último minuto y nunca baja de 1", () => {
    expect(mensajeBloqueo(en(60_000), ahora)).toContain("1 minuto e");
    expect(mensajeBloqueo(en(1_000), ahora)).toContain("1 minuto e");
    expect(mensajeBloqueo(en(-5_000), ahora)).toContain("1 minuto e");
  });
});
