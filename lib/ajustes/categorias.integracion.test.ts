import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { crearDbPrueba, limpiarBd } from "../../tests/ayudas-bd";
import {
  actualizarCategoria,
  cambiarEstadoCategoria,
  categoriaSchema,
  crearCategoria,
  describirUsoCategoria,
  eliminarCategoria,
  listarCategorias,
  obtenerCategoria,
} from "./categorias";

const db = crearDbPrueba();
beforeEach(() => limpiarBd(db));
afterAll(() => db.$disconnect());

const datos = (extra: Record<string, string> = {}) =>
  categoriaSchema.parse({ nombre: "Alquiler", tipo: "gasto", ...extra });

async function usarEnGastoFijo(categoriaId: number) {
  const cuenta = await db.cuenta.create({ data: { nombre: "Caja", tipo: "caja", fechaSaldoInicial: new Date("2027-01-01") } });
  return db.gastoFijo.create({
    data: { detalle: "Local", categoriaId, monto: "100.00", dia: 1, cuentaId: cuenta.id, conIgv: false },
  });
}

describe("categoriaSchema", () => {
  it("limpia espacios y explica cada error", () => {
    expect(datos({ nombre: "  Luz  " }).nombre).toBe("Luz");
    const r = categoriaSchema.safeParse({ nombre: " ", tipo: "otro" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const m = Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]));
      expect(m.nombre).toBe("Escribe el nombre de la categoría");
      expect(m.tipo).toBe("Elige el tipo de categoría");
    }
  });

  it("limita el nombre a 80 caracteres", () => {
    expect(categoriaSchema.safeParse({ nombre: "a".repeat(80), tipo: "gasto" }).success).toBe(true);
    expect(categoriaSchema.safeParse({ nombre: "a".repeat(81), tipo: "gasto" }).success).toBe(false);
  });
});

describe("crear y actualizar", () => {
  it("crea activa", async () => {
    expect((await crearCategoria(db, datos())).activa).toBe(true);
  });

  it("no repite nombre dentro del mismo tipo, sin importar mayúsculas", async () => {
    await crearCategoria(db, datos());
    await expect(crearCategoria(db, datos({ nombre: "ALQUILER" }))).rejects.toThrow("Ya existe una categoría con ese nombre y tipo.");
    expect(await db.categoria.count()).toBe(1);
  });

  it("permite el mismo nombre como gasto y como ingreso", async () => {
    await crearCategoria(db, datos({ nombre: "Otros" }));
    await crearCategoria(db, datos({ nombre: "Otros", tipo: "ingreso" }));
    expect(await db.categoria.count()).toBe(2);
  });

  it("renombra, conservando su propio nombre sin error y sin pisar el de otra", async () => {
    const a = await crearCategoria(db, datos({ nombre: "A" }));
    await crearCategoria(db, datos({ nombre: "B" }));
    await actualizarCategoria(db, a.id, datos({ nombre: "A" }));
    await actualizarCategoria(db, a.id, datos({ nombre: "Alquileres" }));
    expect((await obtenerCategoria(db, a.id))!.nombre).toBe("Alquileres");
    await expect(actualizarCategoria(db, a.id, datos({ nombre: "b" }))).rejects.toThrow("Ya existe");
  });

  it("cambiar el tipo no puede chocar con otra del mismo nombre", async () => {
    const a = await crearCategoria(db, datos({ nombre: "Otros" }));
    await crearCategoria(db, datos({ nombre: "Otros", tipo: "ingreso" }));
    await expect(actualizarCategoria(db, a.id, datos({ nombre: "Otros", tipo: "ingreso" }))).rejects.toThrow("Ya existe");
  });

  it("sin uso se puede cambiar el tipo; con uso no", async () => {
    const libre = await crearCategoria(db, datos({ nombre: "Libre" }));
    await actualizarCategoria(db, libre.id, datos({ nombre: "Libre", tipo: "ingreso" }));
    expect((await obtenerCategoria(db, libre.id))!.tipo).toBe("ingreso");

    const usada = await crearCategoria(db, datos({ nombre: "Usada" }));
    await usarEnGastoFijo(usada.id);
    await expect(actualizarCategoria(db, usada.id, datos({ nombre: "Usada", tipo: "ingreso" }))).rejects.toThrow("no puedes cambiar su tipo");
    await actualizarCategoria(db, usada.id, datos({ nombre: "Usada 2" })); // renombrar sí
    expect((await obtenerCategoria(db, usada.id))!.tipo).toBe("gasto");
  });

  it("falla con mensaje claro si no existe", async () => {
    await expect(actualizarCategoria(db, 999, datos())).rejects.toThrow("La categoría no existe.");
    await expect(cambiarEstadoCategoria(db, 999, false)).rejects.toThrow("La categoría no existe.");
    await expect(eliminarCategoria(db, 999)).rejects.toThrow("La categoría no existe.");
  });
});

describe("estado, lista y eliminar", () => {
  it("desactiva y reactiva sin borrar", async () => {
    const c = await crearCategoria(db, datos());
    await cambiarEstadoCategoria(db, c.id, false);
    expect((await obtenerCategoria(db, c.id))!.activa).toBe(false);
    await cambiarEstadoCategoria(db, c.id, true);
    expect((await obtenerCategoria(db, c.id))!.activa).toBe(true);
  });

  it("la lista pone primero las activas, gastos antes que ingresos, y por nombre", async () => {
    const z = await crearCategoria(db, datos({ nombre: "Zeta" }));
    await crearCategoria(db, datos({ nombre: "Beta" }));
    await crearCategoria(db, datos({ nombre: "Ventas", tipo: "ingreso" }));
    await crearCategoria(db, datos({ nombre: "Alfa" }));
    await cambiarEstadoCategoria(db, z.id, false);
    expect((await listarCategorias(db)).map((c) => c.nombre)).toEqual(["Alfa", "Beta", "Ventas", "Zeta"]);
  });

  it("elimina de verdad una categoría que nunca se usó", async () => {
    const c = await crearCategoria(db, datos());
    await eliminarCategoria(db, c.id);
    expect(await obtenerCategoria(db, c.id)).toBeNull();
  });

  it("no elimina una usada, ni siquiera desactivada; la frase dice dónde se usó", async () => {
    const c = await crearCategoria(db, datos());
    await usarEnGastoFijo(c.id);
    await expect(eliminarCategoria(db, c.id)).rejects.toThrow("ya se usó");
    await cambiarEstadoCategoria(db, c.id, false);
    await expect(eliminarCategoria(db, c.id)).rejects.toThrow("ya se usó");
    expect(await obtenerCategoria(db, c.id)).not.toBeNull();
    const [fila] = await listarCategorias(db);
    expect(describirUsoCategoria(fila._count)).toBe("1 gasto fijo");
    expect(describirUsoCategoria({ gastosFijos: 2 })).toBe("2 gastos fijos");
    expect(describirUsoCategoria({ gastosFijos: 0 })).toBeNull();
  });

  it("la base misma rechaza borrar una categoría referenciada (red de seguridad)", async () => {
    const c = await crearCategoria(db, datos());
    await usarEnGastoFijo(c.id);
    await expect(db.categoria.delete({ where: { id: c.id } })).rejects.toMatchObject({ code: "P2003" });
  });
});
