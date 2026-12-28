import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { crearDbPrueba, limpiarBd } from "../../tests/ayudas-bd";
import { contarConsultasDelMes } from "./estado";

const db = crearDbPrueba();
beforeEach(() => limpiarBd(db));
afterAll(() => db.$disconnect());

const consulta = (iso: string) => db.consultaApisperu.create({ data: { tipo: "ruc", creadoEn: new Date(iso) } });

describe("contarConsultasDelMes", () => {
  it("sin consultas: 0 de 1000", async () => {
    expect(await contarConsultasDelMes(db, new Date("2026-12-27T15:00:00Z"))).toEqual({ usadas: 0, limite: 1000, mes: "diciembre" });
  });

  it("cuenta solo las del mes en hora de Lima", async () => {
    await consulta("2026-11-30T23:59:00Z"); // 18:59 del 30 nov en Lima: noviembre
    await consulta("2026-12-01T04:59:00Z"); // 23:59 del 30 nov en Lima: noviembre
    await consulta("2026-12-01T05:00:00Z"); // 00:00 del 1 dic en Lima: diciembre
    await consulta("2026-12-15T12:00:00Z");
    await consulta("2027-01-01T04:59:00Z"); // 23:59 del 31 dic en Lima: diciembre
    await consulta("2027-01-01T05:00:00Z"); // enero
    const r = await contarConsultasDelMes(db, new Date("2026-12-27T15:00:00Z"));
    expect(r.usadas).toBe(3);
  });

  it("a las 21:00 del 31 en Lima (ya es el mes siguiente en UTC) sigue siendo el mes en curso", async () => {
    await consulta("2026-12-20T12:00:00Z");
    const r = await contarConsultasDelMes(db, new Date("2027-01-01T02:00:00Z")); // 21:00 del 31 dic en Lima
    expect(r).toMatchObject({ usadas: 1, mes: "diciembre" });
  });
});
