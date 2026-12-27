import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { crearDbPrueba, limpiarBd } from "../tests/ayudas-bd";
import { verificarContrasena } from "./contrasena";
import { CUENTAS_INICIALES, ErrorInstalacion, hoyEnLima, instalar } from "./instalacion";

const db = crearDbPrueba();
const DATOS = { ruc: "20556171123", nombre: "Jorge Rojas", contrasena: "clave-inicial-2027" };

beforeEach(() => limpiarBd(db));
afterAll(() => db.$disconnect());

describe("instalar", () => {
  it("crea el usuario admin con la contraseña en argon2, no en claro", async () => {
    await instalar(db, DATOS);
    const usuario = await db.usuario.findUniqueOrThrow({ where: { rucLogin: DATOS.ruc } });
    expect(usuario.rol).toBe("admin");
    expect(usuario.nombre).toBe("Jorge Rojas");
    expect(usuario.hashContrasena).toMatch(/^\$argon2id\$/);
    expect(usuario.hashContrasena).not.toContain(DATOS.contrasena);
    expect(await verificarContrasena(usuario.hashContrasena, DATOS.contrasena)).toBe(true);
  });

  it("crea la fila única de empresa con el mismo RUC y la razón social de WARJ", async () => {
    await instalar(db, DATOS);
    const empresas = await db.empresa.findMany();
    expect(empresas).toHaveLength(1);
    expect(empresas[0]).toMatchObject({
      ruc: "20556171123",
      razonSocial: "WARJ DISTRIBUIDORES S.A.C.",
      cotizacionNumeroInicial: 1,
    });
  });

  it("crea las 3 cuentas con saldo en cero y la fecha de hoy en Lima", async () => {
    // 02:00 UTC del 11 de marzo aún es 10 de marzo, 21:00 en Lima.
    const ahora = new Date("2027-03-11T02:00:00.000Z");
    await instalar(db, DATOS, ahora);
    const cuentas = await db.cuenta.findMany({ orderBy: { id: "asc" } });
    expect(cuentas.map((c) => [c.nombre, c.tipo])).toEqual(
      CUENTAS_INICIALES.map((c) => [c.nombre, c.tipo]),
    );
    for (const cuenta of cuentas) {
      expect(cuenta.saldoInicial.toFixed(2)).toBe("0.00");
      expect(cuenta.fechaSaldoInicial.toISOString()).toBe("2027-03-10T00:00:00.000Z");
      expect(cuenta.activa).toBe(true);
    }
  });

  it("acepta el RUC con espacios y lo guarda limpio", async () => {
    await instalar(db, { ...DATOS, ruc: " 20-5561 71123 " });
    expect(await db.usuario.count({ where: { rucLogin: "20556171123" } })).toBe(1);
  });

  it("no crea un segundo usuario", async () => {
    await instalar(db, DATOS);
    await expect(
      instalar(db, { ...DATOS, ruc: "20131312955", nombre: "Otro" }),
    ).rejects.toThrow(/Ya existe un usuario/);
    expect(await db.usuario.count()).toBe(1);
    expect(await db.cuenta.count()).toBe(3);
  });

  it("dos instalaciones a la vez crean un solo usuario", async () => {
    const resultados = await Promise.allSettled([instalar(db, DATOS), instalar(db, DATOS)]);
    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await db.usuario.count()).toBe(1);
    expect(await db.empresa.count()).toBe(1);
  });

  it("rechaza datos inválidos sin crear nada", async () => {
    await expect(instalar(db, { ...DATOS, ruc: "20556171124" })).rejects.toBeInstanceOf(ErrorInstalacion);
    await expect(instalar(db, { ...DATOS, contrasena: "corta" })).rejects.toThrow(/10 caracteres/);
    await expect(instalar(db, { ...DATOS, nombre: "   " })).rejects.toThrow(/nombre/);
    expect(await db.usuario.count()).toBe(0);
    expect(await db.empresa.count()).toBe(0);
    expect(await db.cuenta.count()).toBe(0);
  });

  it("si algo falla a mitad, no queda nada a medias", async () => {
    // Se fuerza un error al crear las cuentas, al final de la transacción,
    // para comprobar que el usuario y la empresa también se deshacen.
    await db.$executeRawUnsafe(
      `ALTER TABLE "cuenta" ADD CONSTRAINT "prueba_falla" CHECK ("nombre" <> 'Caja chica')`,
    );
    try {
      await expect(instalar(db, DATOS)).rejects.toThrow();
      expect(await db.usuario.count()).toBe(0);
      expect(await db.empresa.count()).toBe(0);
    } finally {
      await db.$executeRawUnsafe(`ALTER TABLE "cuenta" DROP CONSTRAINT "prueba_falla"`);
    }
  });
});

describe("hoyEnLima", () => {
  it("usa el día de Lima (UTC-5), no el de UTC", () => {
    expect(hoyEnLima(new Date("2027-03-11T04:59:00.000Z")).toISOString()).toBe("2027-03-10T00:00:00.000Z");
    expect(hoyEnLima(new Date("2027-03-11T05:00:00.000Z")).toISOString()).toBe("2027-03-11T00:00:00.000Z");
  });
});
