import { describe, expect, it } from "vitest";
import { ITEMS_MENU, ITEM_AJUSTES, rutaActiva } from "./navegacion";

describe("menú", () => {
  it("tiene los cinco módulos de la fase 1, en orden, y Ajustes aparte", () => {
    expect(ITEMS_MENU.map((i) => i.etiqueta)).toEqual([
      "Inicio",
      "Cotizaciones",
      "Proyectos",
      "Registro diario",
      "Clientes",
    ]);
    expect(ITEM_AJUSTES.etiqueta).toBe("Ajustes");
  });

  it("no muestra módulos de fases futuras", () => {
    const etiquetas = [...ITEMS_MENU, ITEM_AJUSTES].map((i) => i.etiqueta);
    for (const futuro of ["Facturación", "Reportes", "Conciliación"]) {
      expect(etiquetas).not.toContain(futuro);
    }
  });

  it("cada ruta es única", () => {
    const rutas = [...ITEMS_MENU, ITEM_AJUSTES].map((i) => i.href);
    expect(new Set(rutas).size).toBe(rutas.length);
  });
});

describe("rutaActiva", () => {
  it("el inicio solo está activo en /", () => {
    expect(rutaActiva("/", "/")).toBe(true);
    expect(rutaActiva("/clientes", "/")).toBe(false);
  });

  it("marca la ruta exacta y sus subrutas", () => {
    expect(rutaActiva("/clientes", "/clientes")).toBe(true);
    expect(rutaActiva("/clientes/12", "/clientes")).toBe(true);
  });

  it("no confunde rutas que solo empiezan igual", () => {
    expect(rutaActiva("/clientes-viejos", "/clientes")).toBe(false);
    expect(rutaActiva("/proyectos", "/cotizaciones")).toBe(false);
  });
});
