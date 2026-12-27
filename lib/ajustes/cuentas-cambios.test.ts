import { describe, expect, it } from "vitest";
import { cambiosDeCuenta } from "./cuentas-cambios";

const antes = { nombre: "BCP", tipo: "banco", saldoInicial: "1250.50", fechaSaldoInicial: "2027-01-01" };

describe("cambiosDeCuenta", () => {
  it("sin cambios devuelve lista vacía, aunque el saldo se escriba distinto", () => {
    expect(cambiosDeCuenta(antes, { ...antes, saldoInicial: "1,250.5", nombre: "  BCP " })).toEqual([]);
  });

  it("describe cada cambio con el valor formateado", () => {
    expect(
      cambiosDeCuenta(antes, { nombre: "BCP soles", tipo: "caja", saldoInicial: "-300", fechaSaldoInicial: "2027-02-15" }),
    ).toEqual([
      { campo: "Nombre", antes: "BCP", despues: "BCP soles" },
      { campo: "Tipo", antes: "Banco", despues: "Caja" },
      { campo: "Saldo inicial", antes: "S/ 1,250.50", despues: "-S/ 300.00" },
      { campo: "Fecha del saldo inicial", antes: "01/01/2027", despues: "15/02/2027" },
    ]);
  });

  it("devuelve solo el campo que cambió", () => {
    const r = cambiosDeCuenta(antes, { ...antes, saldoInicial: "1250.51" });
    expect(r).toEqual([{ campo: "Saldo inicial", antes: "S/ 1,250.50", despues: "S/ 1,250.51" }]);
  });

  it("si lo escrito no es válido devuelve null para que el servidor lo explique", () => {
    expect(cambiosDeCuenta(antes, { ...antes, saldoInicial: "1250,50" })).toBeNull();
    expect(cambiosDeCuenta(antes, { ...antes, nombre: "  " })).toBeNull();
    expect(cambiosDeCuenta(antes, { ...antes, fechaSaldoInicial: "2027-02-30" })).toBeNull();
    expect(cambiosDeCuenta(antes, { ...antes, tipo: "otro" })).toBeNull();
  });
});
