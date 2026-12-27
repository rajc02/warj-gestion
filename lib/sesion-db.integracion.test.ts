import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { crearDbPrueba, crearUsuarioPrueba, limpiarBd } from "../tests/ayudas-bd";
import {
  DURACION_DIA_MS,
  buscarSesionValida,
  cerrarOtrasSesiones,
  cerrarSesionPorToken,
  crearSesion,
  hashToken,
  limpiarSesionesExpiradas,
} from "./sesion-db";

const db = crearDbPrueba();
const AHORA = new Date("2027-03-10T15:00:00.000Z");
const enMs = (ms: number) => new Date(AHORA.getTime() + ms);

beforeEach(() => limpiarBd(db));
afterAll(() => db.$disconnect());

describe("sesiones en la base de datos", () => {
  it("guarda solo el hash del token, nunca el token", async () => {
    const usuario = await crearUsuarioPrueba(db);
    const { token } = await crearSesion(db, usuario.id, false, AHORA);

    const filas = await db.sesion.findMany();
    expect(filas).toHaveLength(1);
    expect(filas[0].tokenHash).toBe(hashToken(token));
    expect(JSON.stringify(filas)).not.toContain(token);
  });

  it("devuelve el usuario sin datos sensibles mientras la sesión vive", async () => {
    const usuario = await crearUsuarioPrueba(db);
    const { token } = await crearSesion(db, usuario.id, false, AHORA);

    const encontrado = await buscarSesionValida(db, token, enMs(1000));
    expect(encontrado).toEqual({
      id: usuario.id,
      rucLogin: "20556171123",
      nombre: "Usuario de prueba",
      rol: "admin",
    });
    expect(encontrado).not.toHaveProperty("hashContrasena");
  });

  it("rechaza un token desconocido", async () => {
    expect(await buscarSesionValida(db, "token-inventado", AHORA)).toBeNull();
  });

  it("sin recordar vence a las 24 horas y se borra al detectarlo", async () => {
    const usuario = await crearUsuarioPrueba(db);
    const { token } = await crearSesion(db, usuario.id, false, AHORA);

    expect(await buscarSesionValida(db, token, enMs(DURACION_DIA_MS - 1))).not.toBeNull();
    expect(await buscarSesionValida(db, token, enMs(DURACION_DIA_MS))).toBeNull();
    expect(await db.sesion.count()).toBe(0);
  });

  it("recordando sigue válida a los 29 días y vence a los 30", async () => {
    const usuario = await crearUsuarioPrueba(db);
    const { token } = await crearSesion(db, usuario.id, true, AHORA);
    const dia = DURACION_DIA_MS;

    expect(await buscarSesionValida(db, token, enMs(29 * dia))).not.toBeNull();
    expect(await buscarSesionValida(db, token, enMs(30 * dia))).toBeNull();
  });

  it("una sesión de un usuario desactivado deja de valer", async () => {
    const usuario = await crearUsuarioPrueba(db);
    const { token } = await crearSesion(db, usuario.id, true, AHORA);
    await db.usuario.update({ where: { id: usuario.id }, data: { activo: false } });

    expect(await buscarSesionValida(db, token, enMs(1000))).toBeNull();
  });

  it("cerrar la sesión invalida el token", async () => {
    const usuario = await crearUsuarioPrueba(db);
    const { token } = await crearSesion(db, usuario.id, false, AHORA);
    await cerrarSesionPorToken(db, token);

    expect(await buscarSesionValida(db, token, enMs(1000))).toBeNull();
  });

  it("al cambiar la contraseña cierra las demás sesiones y conserva la actual", async () => {
    const usuario = await crearUsuarioPrueba(db);
    const otro = await crearUsuarioPrueba(db, { rucLogin: "20131312955" });
    const actual = await crearSesion(db, usuario.id, false, AHORA);
    const vieja = await crearSesion(db, usuario.id, true, AHORA);
    const ajena = await crearSesion(db, otro.id, false, AHORA);

    await cerrarOtrasSesiones(db, usuario.id, actual.token);

    expect(await buscarSesionValida(db, actual.token, AHORA)).not.toBeNull();
    expect(await buscarSesionValida(db, vieja.token, AHORA)).toBeNull();
    expect(await buscarSesionValida(db, ajena.token, AHORA)).not.toBeNull();
  });

  it("limpia solo las sesiones vencidas", async () => {
    const usuario = await crearUsuarioPrueba(db);
    await crearSesion(db, usuario.id, false, AHORA);
    const vigente = await crearSesion(db, usuario.id, true, AHORA);

    const borradas = await limpiarSesionesExpiradas(db, enMs(2 * DURACION_DIA_MS));
    expect(borradas).toBe(1);
    expect(await buscarSesionValida(db, vigente.token, enMs(2 * DURACION_DIA_MS))).not.toBeNull();
  });
});
