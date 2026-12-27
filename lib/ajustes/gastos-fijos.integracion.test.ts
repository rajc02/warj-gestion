import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { crearDbPrueba, limpiarBd } from "../../tests/ayudas-bd";
import { ErrorDeCampo } from "./comun";
import {
  actualizarGastoFijo,
  avisosDeGastoFijo,
  cambiarEstadoGastoFijo,
  crearGastoFijo,
  eliminarGastoFijo,
  gastoFijoSchema,
  listarGastosFijos,
  obtenerGastoFijo,
} from "./gastos-fijos";

const db = crearDbPrueba();
beforeEach(() => limpiarBd(db));
afterAll(() => db.$disconnect());

async function base() {
  const categoria = await db.categoria.create({ data: { nombre: "Alquiler", tipo: "gasto" } });
  const cuenta = await db.cuenta.create({ data: { nombre: "BCP", tipo: "banco", fechaSaldoInicial: new Date("2027-01-01") } });
  return { categoria, cuenta };
}
const entrada = (b: { categoria: { id: number }; cuenta: { id: number } }, extra: Record<string, unknown> = {}) => ({
  detalle: "Alquiler local",
  categoriaId: String(b.categoria.id),
  monto: "1,180.00",
  dia: "5",
  cuentaId: String(b.cuenta.id),
  conIgv: false,
  ...extra,
});
const datos = (b: Parameters<typeof entrada>[0], extra: Record<string, unknown> = {}) => gastoFijoSchema.parse(entrada(b, extra));

describe("gastoFijoSchema", () => {
  it("convierte números, monto exacto y limpia el detalle", async () => {
    const b = await base();
    expect(datos(b, { detalle: "  Local  " })).toEqual({
      detalle: "Local",
      categoriaId: b.categoria.id,
      monto: "1180.00",
      dia: 5,
      cuentaId: b.cuenta.id,
      conIgv: false,
    });
  });

  it("explica cada campo inválido", () => {
    const r = gastoFijoSchema.safeParse({ detalle: " ", categoriaId: "", monto: "12,5", dia: "0", cuentaId: "", conIgv: false });
    expect(r.success).toBe(false);
    if (!r.success) {
      const m = Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]));
      expect(m.detalle).toBe("Escribe el detalle");
      expect(m.categoriaId).toBe("Elige una categoría");
      expect(m.monto).toContain("Usa punto para los decimales");
      expect(m.dia).toBe("Escribe un día entre 1 y 31");
      expect(m.cuentaId).toBe("Elige una cuenta");
    }
  });

  it("el día va de 1 a 31, sin decimales ni texto", () => {
    const ok = (dia: string) => gastoFijoSchema.safeParse({ detalle: "x", categoriaId: "1", monto: "1", dia, cuentaId: "1", conIgv: false }).success;
    expect([ok("1"), ok("28"), ok("29"), ok("30"), ok("31")]).toEqual([true, true, true, true, true]);
    expect([ok("0"), ok("32"), ok("1.5"), ok("-1"), ok("abc"), ok("")]).toEqual([false, false, false, false, false, false]);
  });

  it("el monto debe ser mayor que 0", () => {
    const r = gastoFijoSchema.safeParse({ detalle: "x", categoriaId: "1", monto: "0", dia: "1", cuentaId: "1", conIgv: false });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toBe("El monto debe ser mayor que 0");
  });
});

describe("crear y actualizar", () => {
  it("guarda con IGV y el monto total tal cual (es lo pagado)", async () => {
    const b = await base();
    const g = await crearGastoFijo(db, datos(b, { conIgv: true }));
    const guardado = (await obtenerGastoFijo(db, g.id))!;
    expect([guardado.monto.toFixed(2), guardado.conIgv, guardado.dia, guardado.activo]).toEqual(["1180.00", true, 5, true]);
  });

  it("acepta los días 29, 30 y 31", async () => {
    const b = await base();
    for (const dia of ["29", "30", "31"]) await crearGastoFijo(db, datos(b, { dia }));
    expect((await db.gastoFijo.findMany({ orderBy: { dia: "asc" } })).map((g) => g.dia)).toEqual([29, 30, 31]);
  });

  it("solo acepta categorías de tipo gasto", async () => {
    const b = await base();
    const ingreso = await db.categoria.create({ data: { nombre: "Ventas", tipo: "ingreso" } });
    await expect(crearGastoFijo(db, datos(b, { categoriaId: String(ingreso.id) }))).rejects.toMatchObject({
      campo: "categoriaId",
      message: "Elige una categoría de tipo gasto",
    });
    expect(await db.gastoFijo.count()).toBe(0);
  });

  it("rechaza categorías y cuentas inactivas o inexistentes, diciendo en qué campo", async () => {
    const b = await base();
    const otraCat = await db.categoria.create({ data: { nombre: "Luz", tipo: "gasto", activa: false } });
    const otraCuenta = await db.cuenta.create({ data: { nombre: "Caja", tipo: "caja", fechaSaldoInicial: new Date("2027-01-01"), activa: false } });
    await expect(crearGastoFijo(db, datos(b, { categoriaId: String(otraCat.id) }))).rejects.toMatchObject({ campo: "categoriaId", message: "Esa categoría está inactiva. Elige otra." });
    await expect(crearGastoFijo(db, datos(b, { cuentaId: String(otraCuenta.id) }))).rejects.toMatchObject({ campo: "cuentaId", message: "Esa cuenta está inactiva. Elige otra." });
    await expect(crearGastoFijo(db, datos(b, { categoriaId: "9999" }))).rejects.toBeInstanceOf(ErrorDeCampo);
    await expect(crearGastoFijo(db, datos(b, { cuentaId: "9999" }))).rejects.toMatchObject({ campo: "cuentaId" });
    expect(await db.gastoFijo.count()).toBe(0);
  });

  it("al editar se puede conservar la categoría o cuenta que se desactivó después, pero no elegir otra inactiva", async () => {
    const b = await base();
    const g = await crearGastoFijo(db, datos(b));
    await db.categoria.update({ where: { id: b.categoria.id }, data: { activa: false } });
    await db.cuenta.update({ where: { id: b.cuenta.id }, data: { activa: false } });
    await actualizarGastoFijo(db, g.id, datos(b, { detalle: "Local nuevo", monto: "2000" }));
    expect((await obtenerGastoFijo(db, g.id))!.detalle).toBe("Local nuevo");

    const inactiva = await db.categoria.create({ data: { nombre: "Agua", tipo: "gasto", activa: false } });
    await expect(actualizarGastoFijo(db, g.id, datos(b, { categoriaId: String(inactiva.id) }))).rejects.toMatchObject({ campo: "categoriaId" });
  });

  it("falla con mensaje claro si no existe", async () => {
    const b = await base();
    await expect(actualizarGastoFijo(db, 999, datos(b))).rejects.toThrow("El gasto fijo no existe.");
    await expect(cambiarEstadoGastoFijo(db, 999, false)).rejects.toThrow("El gasto fijo no existe.");
    await expect(eliminarGastoFijo(db, 999)).rejects.toThrow("El gasto fijo no existe.");
  });
});

describe("avisos, estado, lista y eliminar", () => {
  it("avisa cuando la categoría o la cuenta quedaron inactivas", async () => {
    const b = await base();
    await crearGastoFijo(db, datos(b));
    const avisos = async () => avisosDeGastoFijo((await listarGastosFijos(db))[0]);
    expect(await avisos()).toEqual([]);
    await db.cuenta.update({ where: { id: b.cuenta.id }, data: { activa: false } });
    expect(await avisos()).toEqual(["La cuenta está inactiva"]);
    await db.categoria.update({ where: { id: b.categoria.id }, data: { activa: false } });
    expect(await avisos()).toEqual(["La categoría está inactiva", "La cuenta está inactiva"]);
  });

  it("desactiva y reactiva; la lista pone los activos primero, por día", async () => {
    const b = await base();
    const dia20 = await crearGastoFijo(db, datos(b, { detalle: "B", dia: "20" }));
    await crearGastoFijo(db, datos(b, { detalle: "A", dia: "25" }));
    await crearGastoFijo(db, datos(b, { detalle: "C", dia: "1" }));
    await cambiarEstadoGastoFijo(db, dia20.id, false);
    expect((await listarGastosFijos(db)).map((g) => g.detalle)).toEqual(["C", "A", "B"]);
    await cambiarEstadoGastoFijo(db, dia20.id, true);
    expect((await obtenerGastoFijo(db, dia20.id))!.activo).toBe(true);
  });

  it("elimina de verdad un gasto fijo, sin tocar la categoría ni la cuenta", async () => {
    const b = await base();
    const g = await crearGastoFijo(db, datos(b));
    await eliminarGastoFijo(db, g.id);
    expect(await obtenerGastoFijo(db, g.id)).toBeNull();
    expect(await db.categoria.count()).toBe(1);
    expect(await db.cuenta.count()).toBe(1);
  });
});
