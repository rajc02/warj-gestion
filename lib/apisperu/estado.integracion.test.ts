import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { crearDbPrueba, limpiarBd } from "../../tests/ayudas-bd";
import { ajustarContadorDelMes, contarConsultasDelMes } from "./estado";

const db = crearDbPrueba();
beforeEach(() => limpiarBd(db));
afterAll(() => db.$disconnect());

const consulta = (iso: string) => db.consultaApisperu.create({ data: { tipo: "ruc", creadoEn: new Date(iso) } });

describe("contarConsultasDelMes", () => {
  it("sin consultas: 0 de 1000", async () => {
    expect(await contarConsultasDelMes(db, new Date("2026-12-27T15:00:00Z"))).toEqual({ usadas: 0, limite: 1000, mes: "diciembre", ajustadoEn: null });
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

describe("ajustar el contador del mes", () => {
  const ahora = new Date("2026-12-27T15:00:00Z");

  it("el total pasa a ser lo que dice el panel, sin crear consultas falsas", async () => {
    await consulta("2026-12-10T12:00:00Z");
    await consulta("2026-12-11T12:00:00Z");
    expect(await ajustarContadorDelMes(db, "120", ahora)).toEqual({ antes: 2, despues: 120 });
    expect(await contarConsultasDelMes(db, ahora)).toMatchObject({ usadas: 120, ajustadoEn: ahora });
    expect(await db.consultaApisperu.count()).toBe(2); // las reales siguen siendo 2
  });

  it("las consultas hechas después del ajuste se suman al total ajustado", async () => {
    await ajustarContadorDelMes(db, "120", ahora);
    await db.consultaApisperu.create({ data: { tipo: "ruc", creadoEn: new Date("2026-12-27T15:00:01Z") } });
    await db.consultaApisperu.create({ data: { tipo: "dni", creadoEn: new Date("2026-12-28T10:00:00Z") } });
    expect((await contarConsultasDelMes(db, new Date("2026-12-28T11:00:00Z"))).usadas).toBe(122);
  });

  it("las anteriores al ajuste no se cuentan dos veces", async () => {
    await consulta("2026-12-27T14:00:00Z");
    await ajustarContadorDelMes(db, "50", ahora);
    expect((await contarConsultasDelMes(db, ahora)).usadas).toBe(50);
  });

  it("se puede volver a ajustar: reemplaza al anterior", async () => {
    await ajustarContadorDelMes(db, "120", new Date("2026-12-20T15:00:00Z"));
    await consulta("2026-12-22T12:00:00Z");
    expect((await contarConsultasDelMes(db, ahora)).usadas).toBe(121);
    expect(await ajustarContadorDelMes(db, "300", ahora)).toEqual({ antes: 121, despues: 300 });
    expect((await contarConsultasDelMes(db, ahora)).usadas).toBe(300);
    expect(await db.ajusteConsultasApisperu.count()).toBe(1);
  });

  it("acepta 0 y 1000, y rechaza lo demás sin guardar nada", async () => {
    await ajustarContadorDelMes(db, "1000", ahora);
    expect((await contarConsultasDelMes(db, ahora)).usadas).toBe(1000);
    await ajustarContadorDelMes(db, "0", ahora);
    expect((await contarConsultasDelMes(db, ahora)).usadas).toBe(0);
    for (const t of ["", "1001", "-1", "1.5", "abc"]) {
      await expect(ajustarContadorDelMes(db, t, ahora), t).rejects.toMatchObject({ campo: "usadas" });
    }
    expect((await contarConsultasDelMes(db, ahora)).usadas).toBe(0);
  });

  it("al empezar un mes nuevo vuelve a cero: el ajuste era del mes anterior", async () => {
    await ajustarContadorDelMes(db, "900", ahora);
    const enero = new Date("2027-01-02T15:00:00Z");
    expect(await contarConsultasDelMes(db, enero)).toMatchObject({ usadas: 0, mes: "enero", ajustadoEn: null });
    await consulta("2027-01-02T12:00:00Z");
    expect((await contarConsultasDelMes(db, enero)).usadas).toBe(1);
    // y en diciembre el ajuste sigue ahí
    expect((await contarConsultasDelMes(db, ahora)).usadas).toBe(900);
  });

  it("el cambio de mes se mide en hora de Lima", async () => {
    await ajustarContadorDelMes(db, "900", new Date("2026-12-31T23:00:00Z")); // 18:00 del 31 en Lima
    expect((await contarConsultasDelMes(db, new Date("2027-01-01T02:00:00Z"))).usadas).toBe(900); // 21:00 del 31 en Lima
    expect((await contarConsultasDelMes(db, new Date("2027-01-01T05:00:00Z"))).usadas).toBe(0); // ya es enero
  });

  it("la base rechaza valores fuera de 0 a 1000 o un mes mal escrito", async () => {
    await expect(db.ajusteConsultasApisperu.create({ data: { mes: "2026-12", usadas: 1001 } })).rejects.toThrow();
    await expect(db.ajusteConsultasApisperu.create({ data: { mes: "2026-12", usadas: -1 } })).rejects.toThrow();
    await expect(db.ajusteConsultasApisperu.create({ data: { mes: "2026-13", usadas: 5 } })).rejects.toThrow();
  });
});
