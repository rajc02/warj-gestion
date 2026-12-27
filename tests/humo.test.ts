import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";

// Prueba de humo: confirma que el entorno de pruebas y decimal.js funcionan.
// Las pruebas de dinero reales (IGV, redondeo) llegan con la Etapa 1.
describe("entorno de pruebas", () => {
  it("decimal.js no tiene errores de coma flotante", () => {
    expect(0.1 + 0.2).not.toBe(0.3);
    expect(new Decimal("0.1").plus("0.2").toString()).toBe("0.3");
  });
});
