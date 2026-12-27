import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// "server-only" lanza error fuera de un componente de servidor.
vi.mock("server-only", () => ({}));

const SECRETO_VALIDO = "a".repeat(32);

// env.ts valida al importarse, así que cada caso lo importa de nuevo.
async function cargar() {
  vi.resetModules();
  return import("./env");
}

describe("lib/env", () => {
  beforeEach(() => {
    vi.stubEnv("DATABASE_URL", "postgresql://u:p@localhost:5432/db");
    vi.stubEnv("SESSION_SECRET", SECRETO_VALIDO);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("acepta la configuración mínima", async () => {
    const { env } = await cargar();
    expect(env.DATABASE_URL).toContain("postgresql://");
    expect(env.SESSION_SECRET).toBe(SECRETO_VALIDO);
  });

  it("falla si falta DATABASE_URL", async () => {
    vi.stubEnv("DATABASE_URL", "");
    await expect(cargar()).rejects.toThrow(/DATABASE_URL/);
  });

  it("falla si falta SESSION_SECRET", async () => {
    vi.stubEnv("SESSION_SECRET", "");
    await expect(cargar()).rejects.toThrow(/SESSION_SECRET/);
  });

  it("falla si SESSION_SECRET tiene menos de 32 caracteres", async () => {
    vi.stubEnv("SESSION_SECRET", "a".repeat(31));
    await expect(cargar()).rejects.toThrow(/SESSION_SECRET/);
  });

  it("acepta SESSION_SECRET de exactamente 32 caracteres", async () => {
    vi.stubEnv("SESSION_SECRET", "a".repeat(32));
    await expect(cargar()).resolves.toBeDefined();
  });

  it("trata las variables opcionales vacías como no definidas", async () => {
    vi.stubEnv("APISPERU_TOKEN", "");
    vi.stubEnv("S3_ENDPOINT", "");
    const { env } = await cargar();
    expect(env.APISPERU_TOKEN).toBeUndefined();
    expect(env.S3_ENDPOINT).toBeUndefined();
  });

  it("rechaza un S3_ENDPOINT que no es una URL", async () => {
    vi.stubEnv("S3_ENDPOINT", "no-es-url");
    await expect(cargar()).rejects.toThrow(/S3_ENDPOINT/);
  });

  it("no incluye los valores en el mensaje de error", async () => {
    vi.stubEnv("SESSION_SECRET", "secreto-corto-visible");
    const error = await cargar().catch((e: Error) => e);
    expect((error as Error).message).not.toContain("secreto-corto-visible");
  });
});
