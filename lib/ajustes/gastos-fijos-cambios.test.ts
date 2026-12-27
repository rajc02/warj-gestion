import { describe, expect, it } from "vitest";
import { cambiosDeGastoFijo, type DatosGastoFijoTexto } from "./gastos-fijos-cambios";

const nombres = { categorias: { "1": "Alquiler", "2": "Luz" }, cuentas: { "10": "BCP", "11": "Caja chica" } };
const antes: DatosGastoFijoTexto = { detalle: "Local", categoriaId: "1", monto: "1500.00", dia: "5", cuentaId: "10", conIgv: false };

describe("cambiosDeGastoFijo", () => {
  it("sin cambios devuelve lista vacía, aunque el monto se escriba distinto", () => {
    expect(cambiosDeGastoFijo(antes, { ...antes, detalle: " Local ", monto: "1,500.0", dia: "05" }, nombres)).toEqual([]);
  });

  it("describe cada cambio con nombres, no con números", () => {
    expect(
      cambiosDeGastoFijo(antes, { detalle: "Local Surco", categoriaId: "2", monto: "1180", dia: "31", cuentaId: "11", conIgv: true }, nombres),
    ).toEqual([
      { campo: "Detalle", antes: "Local", despues: "Local Surco" },
      { campo: "Categoría", antes: "Alquiler", despues: "Luz" },
      { campo: "Monto mensual", antes: "S/ 1,500.00", despues: "S/ 1,180.00" },
      { campo: "Día del mes", antes: "5", despues: "31" },
      { campo: "Cuenta", antes: "BCP", despues: "Caja chica" },
      { campo: "Lleva IGV", antes: "No", despues: "Sí" },
    ]);
  });

  it("muestra la categoría o cuenta anterior aunque ya no esté entre las opciones", () => {
    const r = cambiosDeGastoFijo({ ...antes, categoriaId: "99" }, { ...antes, categoriaId: "2" }, nombres);
    expect(r).toEqual([{ campo: "Categoría", antes: "", despues: "Luz" }]);
  });

  it("devuelve null si algo no es válido", () => {
    for (const mal of [
      { detalle: " " },
      { monto: "0" },
      { monto: "1500,50" },
      { dia: "0" },
      { dia: "32" },
      { dia: "x" },
      { categoriaId: "" },
      { cuentaId: "77" },
    ]) {
      expect(cambiosDeGastoFijo(antes, { ...antes, ...mal }, nombres), JSON.stringify(mal)).toBeNull();
    }
  });
});
