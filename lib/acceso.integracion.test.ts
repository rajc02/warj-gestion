import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { crearDbPrueba, crearUsuarioPrueba, limpiarBd } from "../tests/ayudas-bd";
import {
  BLOQUEO_MS,
  MAX_INTENTOS_FALLIDOS,
  autenticar,
  limpiarIntentosAntiguos,
} from "./acceso";
import { hashearContrasena } from "./contrasena";

const db = crearDbPrueba();
const RUC = "20556171123";
const OTRO_RUC = "20131312955";
const RUC_INEXISTENTE = "20100047218";
const CLAVE = "clave-correcta-2027";
const AHORA = new Date("2027-03-10T15:00:00.000Z");
const MIN = 60 * 1000;
const en = (ms: number) => new Date(AHORA.getTime() + ms);

let hashClave: string;
beforeAll(async () => {
  hashClave = await hashearContrasena(CLAVE);
});
beforeEach(async () => {
  await limpiarBd(db);
  await crearUsuarioPrueba(db, { rucLogin: RUC, hashContrasena: hashClave });
});
afterAll(() => db.$disconnect());

const fallar = (ruc: string, ahora: Date) =>
  autenticar(db, { ruc, contrasena: "incorrecta-123" }, ahora);
const entrar = (ruc: string, ahora: Date) =>
  autenticar(db, { ruc, contrasena: CLAVE }, ahora);

async function fallarVeces(n: number, ruc = RUC, desde = AHORA) {
  for (let i = 0; i < n; i++) await fallar(ruc, en(desde.getTime() - AHORA.getTime() + i * 1000));
}

describe("autenticar", () => {
  it("deja entrar con RUC y contraseña correctos y registra el acceso", async () => {
    const r = await entrar(RUC, AHORA);
    expect(r.ok).toBe(true);
    const usuario = await db.usuario.findUniqueOrThrow({ where: { rucLogin: RUC } });
    expect(usuario.ultimoAcceso).toEqual(AHORA);
    expect(await db.intentoAcceso.count({ where: { exitoso: true } })).toBe(1);
  });

  it("acepta el RUC con espacios o guiones", async () => {
    expect((await entrar(" 20-5561 71123 ", AHORA)).ok).toBe(true);
  });

  it("contraseña incorrecta, RUC inexistente y usuario inactivo dan el mismo resultado", async () => {
    await crearUsuarioPrueba(db, {
      rucLogin: OTRO_RUC,
      hashContrasena: hashClave,
      activo: false,
    });
    const mala = await fallar(RUC, AHORA);
    const inexistente = await entrar(RUC_INEXISTENTE, AHORA);
    const inactivo = await entrar(OTRO_RUC, AHORA);
    expect(mala).toEqual({ ok: false, motivo: "credenciales" });
    expect(inexistente).toEqual(mala);
    expect(inactivo).toEqual(mala);
  });

  it("un RUC mal formado falla sin registrar el intento", async () => {
    expect(await entrar("123", AHORA)).toEqual({ ok: false, motivo: "credenciales" });
    expect(await entrar("20556171124", AHORA)).toEqual({ ok: false, motivo: "credenciales" });
    expect(await db.intentoAcceso.count()).toBe(0);
  });
});

describe("bloqueo por intentos", () => {
  it("los primeros 4 fallos no bloquean", async () => {
    await fallarVeces(MAX_INTENTOS_FALLIDOS - 1);
    const r = await entrar(RUC, en(10_000));
    expect(r.ok).toBe(true);
  });

  it("tras 5 fallos bloquea 15 minutos, aunque la contraseña sea la correcta", async () => {
    await fallarVeces(5);
    const ultimoFallo = en(4000);
    const r = await entrar(RUC, en(10_000));
    expect(r).toEqual({
      ok: false,
      motivo: "bloqueado",
      hasta: new Date(ultimoFallo.getTime() + BLOQUEO_MS),
    });
  });

  it("insistir durante el bloqueo no lo alarga ni suma intentos", async () => {
    await fallarVeces(5);
    for (let i = 0; i < 10; i++) await fallar(RUC, en(60_000 + i * 1000));
    expect(await db.intentoAcceso.count()).toBe(5);
    const r = await entrar(RUC, en(5 * MIN));
    expect(r).toMatchObject({ ok: false, motivo: "bloqueado" });
    // El bloqueo termina 15 minutos después del 5.º fallo, no del último intento.
    expect((await entrar(RUC, en(4000 + BLOQUEO_MS))).ok).toBe(true);
  });

  it("sigue bloqueado 1 segundo antes de los 15 minutos y se libera justo a los 15", async () => {
    await fallarVeces(5);
    const finBloqueo = 4000 + BLOQUEO_MS;
    expect((await entrar(RUC, en(finBloqueo - 1000))).ok).toBe(false);
    expect((await entrar(RUC, en(finBloqueo))).ok).toBe(true);
  });

  it("al terminar el bloqueo vuelven a darse 5 intentos nuevos", async () => {
    await fallarVeces(5);
    const despues = 4000 + BLOQUEO_MS;
    for (let i = 0; i < 4; i++) await fallar(RUC, en(despues + i * 1000));
    expect((await entrar(RUC, en(despues + 10_000))).ok).toBe(true);
  });

  it("los fallos de hace más de 15 minutos no cuentan", async () => {
    await fallarVeces(4);
    await fallar(RUC, en(20 * MIN));
    expect((await entrar(RUC, en(20 * MIN + 1000))).ok).toBe(true);
  });

  it("un acceso correcto reinicia la cuenta", async () => {
    await fallarVeces(4);
    expect((await entrar(RUC, en(10_000))).ok).toBe(true);
    for (let i = 0; i < 4; i++) await fallar(RUC, en(20_000 + i * 1000));
    expect((await entrar(RUC, en(30_000))).ok).toBe(true);
  });

  it("también bloquea un RUC inexistente, sin delatar si existe", async () => {
    for (let i = 0; i < 5; i++) await fallar(RUC_INEXISTENTE, en(i * 1000));
    const r = await entrar(RUC_INEXISTENTE, en(10_000));
    expect(r).toMatchObject({ ok: false, motivo: "bloqueado" });
  });

  it("el bloqueo de un RUC no afecta a otro", async () => {
    await crearUsuarioPrueba(db, { rucLogin: OTRO_RUC, hashContrasena: hashClave });
    await fallarVeces(5);
    expect((await entrar(OTRO_RUC, en(10_000))).ok).toBe(true);
  });

  it("intentos simultáneos no se saltan el límite", async () => {
    const resultados = await Promise.all(
      Array.from({ length: 12 }, () => fallar(RUC, AHORA)),
    );
    const registrados = await db.intentoAcceso.count({ where: { ruc: RUC } });
    expect(registrados).toBe(MAX_INTENTOS_FALLIDOS);
    expect(resultados.filter((r) => r.ok === false && r.motivo === "credenciales")).toHaveLength(5);
    expect(resultados.filter((r) => r.ok === false && r.motivo === "bloqueado")).toHaveLength(7);
  });
});

describe("limpiarIntentosAntiguos", () => {
  it("borra los de más de 30 días y conserva los recientes", async () => {
    await fallar(RUC, new Date(AHORA.getTime() - 31 * 24 * 60 * MIN));
    await fallar(RUC, new Date(AHORA.getTime() - 29 * 24 * 60 * MIN));
    expect(await limpiarIntentosAntiguos(db, AHORA)).toBe(1);
    expect(await db.intentoAcceso.count()).toBe(1);
  });
});
