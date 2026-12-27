import { describe, expect, it } from "vitest";
import {
  DURACION_DIA_MS,
  DURACION_RECORDAR_MS,
  calcularExpiracion,
  generarToken,
  hashToken,
} from "./sesion-db";

describe("tokens de sesión", () => {
  it("genera tokens largos, distintos y seguros para una cookie", () => {
    const a = generarToken();
    const b = generarToken();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/); // 32 bytes en base64url
  });

  it("el hash es estable, de 64 caracteres y no revela el token", () => {
    const token = generarToken();
    expect(hashToken(token)).toBe(hashToken(token));
    expect(hashToken(token)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken(token)).not.toContain(token);
    expect(hashToken(token)).not.toBe(hashToken(generarToken()));
  });
});

describe("expiración", () => {
  const ahora = new Date("2027-03-10T15:00:00.000Z");

  it("sin recordar dura 24 horas", () => {
    expect(calcularExpiracion(false, ahora).getTime() - ahora.getTime()).toBe(
      DURACION_DIA_MS,
    );
    expect(calcularExpiracion(false, ahora).toISOString()).toBe("2027-03-11T15:00:00.000Z");
  });

  it("recordando dura 30 días", () => {
    expect(calcularExpiracion(true, ahora).getTime() - ahora.getTime()).toBe(
      DURACION_RECORDAR_MS,
    );
    expect(calcularExpiracion(true, ahora).toISOString()).toBe("2027-04-09T15:00:00.000Z");
  });
});
