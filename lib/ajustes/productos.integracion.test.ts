import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { crearDbPrueba, limpiarBd } from "../../tests/ayudas-bd";
import {
  actualizarProducto,
  cambiarEstadoProducto,
  crearProducto,
  eliminarProducto,
  listarProductos,
  obtenerProducto,
  productoSchema,
} from "./productos";

const db = crearDbPrueba();
beforeEach(() => limpiarBd(db));
afterAll(() => db.$disconnect());

const entrada = (extra: Record<string, string> = {}) => ({
  descripcion: "Cable 2x12",
  unidad: "m",
  precioBase: "3.50",
  ...extra,
});
const datos = (extra: Record<string, string> = {}) => productoSchema.parse(entrada(extra));

describe("productoSchema", () => {
  it("convierte el precio a decimal exacto y limpia espacios", () => {
    const d = datos({ descripcion: "  Cable  ", unidad: " m ", precioBase: "1,250.5" });
    expect(d).toEqual({ descripcion: "Cable", unidad: "m", precioBase: "1250.50" });
  });

  it("acepta precio cero pero no negativo", () => {
    expect(datos({ precioBase: "0" }).precioBase).toBe("0.00");
    const r = productoSchema.safeParse(entrada({ precioBase: "-1" }));
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toBe("El precio no puede ser negativo");
  });

  it("explica cada campo inválido", () => {
    const r = productoSchema.safeParse({ descripcion: " ", unidad: "", precioBase: "12,5" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const m = Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]));
      expect(m.descripcion).toBe("Escribe la descripción");
      expect(m.unidad).toBe("Escribe la unidad");
      expect(m.precioBase).toContain("Usa punto para los decimales");
    }
  });

  it("respeta los límites de largo", () => {
    expect(productoSchema.safeParse(entrada({ descripcion: "a".repeat(500) })).success).toBe(true);
    expect(productoSchema.safeParse(entrada({ descripcion: "a".repeat(501) })).success).toBe(false);
    expect(productoSchema.safeParse(entrada({ unidad: "a".repeat(21) })).success).toBe(false);
  });

  it("guarda los saltos de línea del navegador (\\r\\n) como \\n", () => {
    expect(datos({ descripcion: "Línea 1\r\nLínea 2" }).descripcion).toBe("Línea 1\nLínea 2");
  });

  it("conserva los saltos de línea de la descripción", () => {
    expect(datos({ descripcion: "Línea 1\nLínea 2" }).descripcion).toBe("Línea 1\nLínea 2");
  });
});

describe("crear, actualizar y estado", () => {
  it("guarda el precio sin perder centavos y nace activo", async () => {
    const p = await crearProducto(db, datos({ precioBase: "9,999,999,999.99" }));
    expect(p.activo).toBe(true);
    expect((await obtenerProducto(db, p.id))!.precioBase.toFixed(2)).toBe("9999999999.99");
  });

  it("no repite descripción y unidad, sin importar mayúsculas; otra unidad sí", async () => {
    await crearProducto(db, datos());
    await expect(crearProducto(db, datos({ descripcion: "CABLE 2X12", unidad: "M" }))).rejects.toThrow("Ya existe un producto con esa descripción y unidad.");
    await crearProducto(db, datos({ unidad: "rollo" }));
    expect(await db.producto.count()).toBe(2);
  });

  it("actualiza todos los campos y puede conservar su propia identidad", async () => {
    const a = await crearProducto(db, datos());
    await crearProducto(db, datos({ unidad: "rollo" }));
    await actualizarProducto(db, a.id, datos({ precioBase: "4" }));
    await actualizarProducto(db, a.id, datos({ descripcion: "Cable 2x14", unidad: "km", precioBase: "10" }));
    const g = (await obtenerProducto(db, a.id))!;
    expect([g.descripcion, g.unidad, g.precioBase.toFixed(2)]).toEqual(["Cable 2x14", "km", "10.00"]);
    await expect(actualizarProducto(db, a.id, datos({ descripcion: "cable 2x12", unidad: "ROLLO" }))).rejects.toThrow("Ya existe");
  });

  it("desactiva y reactiva sin borrar; la lista pone los activos primero, por descripción", async () => {
    const z = await crearProducto(db, datos({ descripcion: "Zeta" }));
    await crearProducto(db, datos({ descripcion: "Beta" }));
    await crearProducto(db, datos({ descripcion: "Alfa" }));
    await cambiarEstadoProducto(db, z.id, false);
    expect((await listarProductos(db)).map((p) => p.descripcion)).toEqual(["Alfa", "Beta", "Zeta"]);
    await cambiarEstadoProducto(db, z.id, true);
    expect((await obtenerProducto(db, z.id))!.activo).toBe(true);
  });

  it("falla con mensaje claro si no existe", async () => {
    await expect(actualizarProducto(db, 999, datos())).rejects.toThrow("El producto no existe.");
    await expect(cambiarEstadoProducto(db, 999, false)).rejects.toThrow("El producto no existe.");
    await expect(eliminarProducto(db, 999)).rejects.toThrow("El producto no existe.");
  });
});

describe("eliminar", () => {
  it("elimina de verdad un producto que nunca se usó, sin tocar los demás", async () => {
    const a = await crearProducto(db, datos());
    const b = await crearProducto(db, datos({ unidad: "rollo" }));
    await eliminarProducto(db, a.id);
    expect(await obtenerProducto(db, a.id)).toBeNull();
    expect(await obtenerProducto(db, b.id)).not.toBeNull();
  });
});
