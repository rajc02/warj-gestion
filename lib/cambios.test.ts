import { describe, expect, it } from "vitest";
import { cambiosEntre } from "./cambios";

describe("cambiosEntre", () => {
  it("devuelve solo lo que cambió, en el mismo orden", () => {
    const r = cambiosEntre([
      { campo: "Nombre", antes: "A", despues: "A" },
      { campo: "Tipo", antes: "Banco", despues: "Caja" },
      { campo: "Saldo", antes: "S/ 1.00", despues: "S/ 2.00" },
    ]);
    expect(r.map((c) => c.campo)).toEqual(["Tipo", "Saldo"]);
  });

  it("sin cambios devuelve una lista vacía", () => {
    expect(cambiosEntre([{ campo: "Nombre", antes: "A", despues: "A" }])).toEqual([]);
  });

  it("distingue mayúsculas: renombrar 'bcp' a 'BCP' es un cambio", () => {
    expect(cambiosEntre([{ campo: "Nombre", antes: "bcp", despues: "BCP" }])).toHaveLength(1);
  });
});
