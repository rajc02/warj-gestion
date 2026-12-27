import { describe, expect, it } from "vitest";
import { cambiosDeCategoria } from "./categorias-cambios";

const antes = { nombre: "Alquiler", tipo: "gasto" };

describe("cambiosDeCategoria", () => {
  it("sin cambios devuelve lista vacía, aunque sobren espacios", () => {
    expect(cambiosDeCategoria(antes, { nombre: "  Alquiler ", tipo: "gasto" })).toEqual([]);
  });

  it("describe nombre y tipo", () => {
    expect(cambiosDeCategoria(antes, { nombre: "Alquileres", tipo: "ingreso" })).toEqual([
      { campo: "Nombre", antes: "Alquiler", despues: "Alquileres" },
      { campo: "Tipo", antes: "Gasto", despues: "Ingreso" },
    ]);
  });

  it("si lo escrito no es válido devuelve null", () => {
    expect(cambiosDeCategoria(antes, { nombre: " ", tipo: "gasto" })).toBeNull();
    expect(cambiosDeCategoria(antes, { nombre: "X", tipo: "otro" })).toBeNull();
  });
});
