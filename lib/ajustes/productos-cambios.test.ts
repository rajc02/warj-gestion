import { describe, expect, it } from "vitest";
import { cambiosDeProducto } from "./productos-cambios";

const antes = { descripcion: "Cable 2x12", unidad: "m", precioBase: "3.50" };

describe("cambiosDeProducto", () => {
  it("sin cambios devuelve lista vacía, aunque el precio se escriba distinto", () => {
    expect(cambiosDeProducto(antes, { descripcion: " Cable 2x12 ", unidad: "m ", precioBase: "3.5" })).toEqual([]);
  });

  it("describe cada cambio con el precio formateado", () => {
    expect(cambiosDeProducto(antes, { descripcion: "Cable 2x14", unidad: "rollo", precioBase: "1,250.5" })).toEqual([
      { campo: "Descripción", antes: "Cable 2x12", despues: "Cable 2x14" },
      { campo: "Unidad", antes: "m", despues: "rollo" },
      { campo: "Precio base", antes: "S/ 3.50", despues: "S/ 1,250.50" },
    ]);
  });

  it("un salto de línea \\r\\n del navegador no cuenta como cambio", () => {
    const multi = { ...antes, descripcion: "Línea 1\nLínea 2" };
    expect(cambiosDeProducto(multi, { ...multi, descripcion: "Línea 1\r\nLínea 2" })).toEqual([]);
  });

  it("detecta un cambio de un solo céntimo", () => {
    expect(cambiosDeProducto(antes, { ...antes, precioBase: "3.51" })).toEqual([
      { campo: "Precio base", antes: "S/ 3.50", despues: "S/ 3.51" },
    ]);
  });

  it("devuelve null si algo no es válido", () => {
    expect(cambiosDeProducto(antes, { ...antes, descripcion: " " })).toBeNull();
    expect(cambiosDeProducto(antes, { ...antes, unidad: "" })).toBeNull();
    expect(cambiosDeProducto(antes, { ...antes, precioBase: "3,50" })).toBeNull();
    expect(cambiosDeProducto(antes, { ...antes, precioBase: "-1" })).toBeNull();
  });
});
