import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { hashearContrasena, verificarContrasena } from "../contrasena";
import { crearSesion, buscarSesionValida } from "../sesion-db";
import { crearDbPrueba, crearUsuarioPrueba, limpiarBd } from "../../tests/ayudas-bd";
import { cambiarContrasena, cambioContrasenaSchema, obtenerUltimoAcceso } from "./seguridad";

const db = crearDbPrueba();
beforeEach(() => limpiarBd(db));
afterAll(() => db.$disconnect());

const ACTUAL = "clave-inicial-2027";
async function usuario() {
  return crearUsuarioPrueba(db, { hashContrasena: await hashearContrasena(ACTUAL) });
}
const datos = (extra: Record<string, string> = {}) =>
  cambioContrasenaSchema.parse({ actual: ACTUAL, nueva: "otra-clave-2028", repetir: "otra-clave-2028", ...extra });

describe("cambioContrasenaSchema", () => {
  it("pide cada campo, mínimo 10 y que coincidan", () => {
    const r = cambioContrasenaSchema.safeParse({ actual: "", nueva: "corta", repetir: "" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const m = Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]));
      expect(m.actual).toBe("Escribe tu contraseña actual");
      expect(m.nueva).toBe("La contraseña debe tener al menos 10 caracteres");
      expect(m.repetir).toBe("Repite la contraseña nueva");
    }
  });

  it("la repetición debe coincidir", () => {
    const r = cambioContrasenaSchema.safeParse({ actual: ACTUAL, nueva: "otra-clave-2028", repetir: "otra-clave-2029" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]).toMatchObject({ path: ["repetir"], message: "Las contraseñas no coinciden" });
  });

  it("la nueva no puede ser igual a la actual", () => {
    const r = cambioContrasenaSchema.safeParse({ actual: ACTUAL, nueva: ACTUAL, repetir: ACTUAL });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]).toMatchObject({ path: ["nueva"] });
  });

  it("acepta exactamente 10 caracteres y espacios dentro", () => {
    expect(cambioContrasenaSchema.safeParse({ actual: "x", nueva: "1234567890", repetir: "1234567890" }).success).toBe(true);
    expect(cambioContrasenaSchema.safeParse({ actual: "x", nueva: "123456789", repetir: "123456789" }).success).toBe(false);
  });
});

describe("cambiarContrasena", () => {
  it("cambia la contraseña, cierra las demás sesiones y conserva la actual", async () => {
    const u = await usuario();
    const aqui = await crearSesion(db, u.id, false);
    const otra = await crearSesion(db, u.id, true);
    const tercera = await crearSesion(db, u.id, false);

    expect(await cambiarContrasena(db, u.id, datos(), aqui.token)).toEqual({ sesionesCerradas: 2 });

    const guardado = (await db.usuario.findUnique({ where: { id: u.id } }))!;
    expect(await verificarContrasena(guardado.hashContrasena, "otra-clave-2028")).toBe(true);
    expect(await verificarContrasena(guardado.hashContrasena, ACTUAL)).toBe(false);
    expect(await buscarSesionValida(db, aqui.token)).not.toBeNull();
    expect(await buscarSesionValida(db, otra.token)).toBeNull();
    expect(await buscarSesionValida(db, tercera.token)).toBeNull();
  });

  it("no toca las sesiones de otros usuarios", async () => {
    const u = await usuario();
    const otro = await crearUsuarioPrueba(db, { rucLogin: "20100070970" });
    const aqui = await crearSesion(db, u.id, false);
    const ajena = await crearSesion(db, otro.id, false);
    await cambiarContrasena(db, u.id, datos(), aqui.token);
    expect(await buscarSesionValida(db, ajena.token)).not.toBeNull();
  });

  it("con la contraseña actual equivocada no cambia nada ni cierra sesiones", async () => {
    const u = await usuario();
    const aqui = await crearSesion(db, u.id, false);
    const otra = await crearSesion(db, u.id, false);
    await expect(cambiarContrasena(db, u.id, datos({ actual: "equivocada-123" }), aqui.token)).rejects.toMatchObject({
      campo: "actual",
      message: "La contraseña actual no es correcta",
    });
    const guardado = (await db.usuario.findUnique({ where: { id: u.id } }))!;
    expect(await verificarContrasena(guardado.hashContrasena, ACTUAL)).toBe(true);
    expect(await buscarSesionValida(db, otra.token)).not.toBeNull();
  });

  it("un usuario inactivo no puede cambiarla", async () => {
    const u = await crearUsuarioPrueba(db, { activo: false, hashContrasena: await hashearContrasena(ACTUAL) });
    await expect(cambiarContrasena(db, u.id, datos(), undefined)).rejects.toThrow("No se encontró tu usuario.");
  });
});

describe("obtenerUltimoAcceso", () => {
  it("devuelve null si nunca entró y la fecha si entró", async () => {
    const u = await usuario();
    expect(await obtenerUltimoAcceso(db, u.id)).toBeNull();
    const cuando = new Date("2026-12-20T15:00:00Z");
    await db.usuario.update({ where: { id: u.id }, data: { ultimoAcceso: cuando } });
    expect(await obtenerUltimoAcceso(db, u.id)).toEqual(cuando);
  });
});
