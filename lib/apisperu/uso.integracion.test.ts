import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { crearDbPrueba, limpiarBd } from "../../tests/ayudas-bd";
import { ajustarContadorDelMes, contarConsultasDelMes } from "./estado";
import { consultarRegistrando } from "./uso";

const db = crearDbPrueba();
beforeEach(() => limpiarBd(db));
afterAll(() => db.$disconnect());

const AHORA = new Date("2026-12-27T15:00:00Z");
const ok = (async () =>
  new Response(JSON.stringify({ razonSocial: "WARJ SAC", estado: "ACTIVO", condicion: "HABIDO", direccion: "AV 1" }))) as unknown as typeof fetch;
const entrada = { tipo: "ruc" as const, numero: "20556171123", token: "tok", buscar: ok };

describe("consultarRegistrando", () => {
  it("cada consulta suma una al contador del mes", async () => {
    await consultarRegistrando(db, entrada, AHORA);
    await consultarRegistrando(db, { ...entrada, tipo: "dni", numero: "45781236" }, AHORA);
    expect((await contarConsultasDelMes(db, AHORA)).usadas).toBe(2);
    expect((await db.consultaApisperu.findMany({ orderBy: { id: "asc" } })).map((c) => c.tipo)).toEqual(["ruc", "dni"]);
  });

  it("sin token no consulta ni cuenta", async () => {
    const r = await consultarRegistrando(db, { ...entrada, token: undefined }, AHORA);
    expect(r).toMatchObject({ ok: false, motivo: "sin_token" });
    expect((await contarConsultasDelMes(db, AHORA)).usadas).toBe(0);
  });

  it("cuenta también una consulta que falla en el servicio", async () => {
    const mala = (async () => new Response("{}", { status: 503 })) as unknown as typeof fetch;
    await consultarRegistrando(db, { ...entrada, buscar: mala }, AHORA);
    expect((await contarConsultasDelMes(db, AHORA)).usadas).toBe(1);
  });

  it("al llegar a 1,000 ya no consulta y lo explica", async () => {
    await db.consultaApisperu.createMany({ data: Array.from({ length: 1000 }, () => ({ tipo: "ruc", creadoEn: AHORA })) });
    let llamadas = 0;
    const espia = (async () => { llamadas++; return ok(""); }) as unknown as typeof fetch;
    const r = await consultarRegistrando(db, { ...entrada, buscar: espia }, AHORA);
    expect(r).toMatchObject({ ok: false, motivo: "limite" });
    expect(llamadas).toBe(0);
    expect((await contarConsultasDelMes(db, AHORA)).usadas).toBe(1000);
  });

  it("con 999 todavía consulta (la última del mes)", async () => {
    await db.consultaApisperu.createMany({ data: Array.from({ length: 999 }, () => ({ tipo: "ruc", creadoEn: AHORA })) });
    expect(await consultarRegistrando(db, entrada, AHORA)).toMatchObject({ ok: true });
    expect((await contarConsultasDelMes(db, AHORA)).usadas).toBe(1000);
  });
});

describe("el límite usa el total ajustado", () => {
  it("con el contador ajustado a 1000 ya no consulta", async () => {
    await ajustarContadorDelMes(db, "1000", AHORA);
    let llamadas = 0;
    const espia = (async () => { llamadas++; return ok(""); }) as unknown as typeof fetch;
    expect(await consultarRegistrando(db, { ...entrada, buscar: espia }, AHORA)).toMatchObject({ ok: false, motivo: "limite" });
    expect(llamadas).toBe(0);
  });

  it("ajustado a 998 deja hacer dos consultas más y la tercera ya no", async () => {
    await ajustarContadorDelMes(db, "998", new Date(AHORA.getTime() - 1000));
    const a = await consultarRegistrando(db, entrada, AHORA);
    const b = await consultarRegistrando(db, entrada, new Date(AHORA.getTime() + 1000));
    const c = await consultarRegistrando(db, entrada, new Date(AHORA.getTime() + 2000));
    expect([a.ok, b.ok, c.ok]).toEqual([true, true, false]);
    expect((await contarConsultasDelMes(db, new Date(AHORA.getTime() + 3000))).usadas).toBe(1000);
  });

  it("ajustar hacia abajo libera consultas aunque las reales sean más", async () => {
    await db.consultaApisperu.createMany({ data: Array.from({ length: 1000 }, () => ({ tipo: "ruc", creadoEn: AHORA })) });
    expect(await consultarRegistrando(db, entrada, AHORA)).toMatchObject({ ok: false, motivo: "limite" });
    await ajustarContadorDelMes(db, "10", new Date(AHORA.getTime() + 500));
    expect(await consultarRegistrando(db, entrada, new Date(AHORA.getTime() + 1000))).toMatchObject({ ok: true });
  });
});
