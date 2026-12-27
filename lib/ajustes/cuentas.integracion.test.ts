import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { crearDbPrueba, limpiarBd } from "../../tests/ayudas-bd";
import { ErrorAjustes } from "./comun";
import {
  actualizarCuenta,
  cambiarEstadoCuenta,
  crearCuenta,
  cuentaSchema,
  listarCuentas,
  obtenerCuenta,
} from "./cuentas";

const db = crearDbPrueba();
beforeEach(() => limpiarBd(db));
afterAll(() => db.$disconnect());

const entrada = (extra: Record<string, string> = {}) => ({
  nombre: "BCP cuenta corriente",
  tipo: "banco",
  saldoInicial: "1,250.50",
  fechaSaldoInicial: "2027-01-01",
  ...extra,
});
const datos = (extra: Record<string, string> = {}) => cuentaSchema.parse(entrada(extra));

describe("cuentaSchema", () => {
  it("convierte el saldo a decimal exacto y la fecha a día UTC", () => {
    const d = datos();
    expect(d.saldoInicial).toBe("1250.50");
    expect(d.fechaSaldoInicial.toISOString()).toBe("2027-01-01T00:00:00.000Z");
  });

  it("explica cada campo inválido", () => {
    const r = cuentaSchema.safeParse(entrada({ nombre: " ", tipo: "otro", saldoInicial: "1250,50", fechaSaldoInicial: "2027-02-30" }));
    expect(r.success).toBe(false);
    if (!r.success) {
      const m = Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]));
      expect(m.nombre).toBe("Escribe el nombre de la cuenta");
      expect(m.tipo).toBe("Elige el tipo de cuenta");
      expect(m.saldoInicial).toContain("Usa punto para los decimales");
      expect(m.fechaSaldoInicial).toBe("Elige una fecha válida");
    }
  });

  it("acepta saldo cero y saldo negativo (sobregiro)", () => {
    expect(datos({ saldoInicial: "0" }).saldoInicial).toBe("0.00");
    expect(datos({ saldoInicial: "-300" }).saldoInicial).toBe("-300.00");
  });
});

describe("crear y actualizar", () => {
  it("guarda el saldo sin perder centavos", async () => {
    const c = await crearCuenta(db, datos({ saldoInicial: "9,999,999,999.99" }));
    expect((await obtenerCuenta(db, c.id))!.saldoInicial.toFixed(2)).toBe("9999999999.99");
    const d = await crearCuenta(db, datos({ nombre: "Caja chica", tipo: "caja", saldoInicial: "0.10" }));
    expect((await obtenerCuenta(db, d.id))!.saldoInicial.toFixed(2)).toBe("0.10");
  });

  it("la fecha vuelve como el mismo día", async () => {
    const c = await crearCuenta(db, datos({ fechaSaldoInicial: "2027-12-31" }));
    expect((await obtenerCuenta(db, c.id))!.fechaSaldoInicial.toISOString().slice(0, 10)).toBe("2027-12-31");
  });

  it("nace activa", async () => {
    const c = await crearCuenta(db, datos());
    expect(c.activa).toBe(true);
  });

  it("no permite dos cuentas con el mismo nombre, sin importar mayúsculas", async () => {
    await crearCuenta(db, datos({ nombre: "BCP cuenta corriente" }));
    await expect(crearCuenta(db, datos({ nombre: "bcp CUENTA corriente" }))).rejects.toThrow("Ya existe una cuenta con ese nombre.");
    expect(await db.cuenta.count()).toBe(1);
  });

  it("actualiza todos los campos", async () => {
    const c = await crearCuenta(db, datos());
    await actualizarCuenta(db, c.id, datos({ nombre: "BCP soles", tipo: "caja", saldoInicial: "10", fechaSaldoInicial: "2027-02-01" }));
    const g = (await obtenerCuenta(db, c.id))!;
    expect([g.nombre, g.tipo, g.saldoInicial.toFixed(2), g.fechaSaldoInicial.toISOString().slice(0, 10)]).toEqual(["BCP soles", "caja", "10.00", "2027-02-01"]);
  });

  it("al editar puede conservar su propio nombre, pero no tomar el de otra", async () => {
    const a = await crearCuenta(db, datos({ nombre: "A" }));
    await crearCuenta(db, datos({ nombre: "B" }));
    await actualizarCuenta(db, a.id, datos({ nombre: "A", saldoInicial: "5" }));
    await expect(actualizarCuenta(db, a.id, datos({ nombre: "b" }))).rejects.toThrow("Ya existe una cuenta con ese nombre.");
  });

  it("falla con mensaje claro si la cuenta no existe", async () => {
    await expect(actualizarCuenta(db, 999, datos())).rejects.toBeInstanceOf(ErrorAjustes);
    await expect(cambiarEstadoCuenta(db, 999, false)).rejects.toThrow("La cuenta no existe.");
  });
});

describe("activar y desactivar", () => {
  it("desactiva y reactiva sin borrar nada", async () => {
    const c = await crearCuenta(db, datos());
    await cambiarEstadoCuenta(db, c.id, false);
    expect((await obtenerCuenta(db, c.id))!.activa).toBe(false);
    await cambiarEstadoCuenta(db, c.id, true);
    expect((await obtenerCuenta(db, c.id))!.activa).toBe(true);
    expect(await db.cuenta.count()).toBe(1);
  });

  it("la lista muestra primero las activas, y por orden de creación", async () => {
    const a = await crearCuenta(db, datos({ nombre: "A" }));
    await crearCuenta(db, datos({ nombre: "B" }));
    await crearCuenta(db, datos({ nombre: "C" }));
    await cambiarEstadoCuenta(db, a.id, false);
    expect((await listarCuentas(db)).map((c) => c.nombre)).toEqual(["B", "C", "A"]);
  });
});
