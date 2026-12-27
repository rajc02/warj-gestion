import { cambiosEntre, type Cambio } from "@/lib/cambios";
import { formatearSoles, leerMonto } from "@/lib/dinero";

export type DatosGastoFijoTexto = {
  detalle: string;
  categoriaId: string;
  monto: string; // "1180.00"
  dia: string;
  cuentaId: string;
  conIgv: boolean;
};

// Nombres para mostrar en lugar de los números de categoría y de cuenta.
export type Nombres = { categorias: Record<string, string>; cuentas: Record<string, string> };

// El "antes → después" que se muestra al guardar una edición. Devuelve null si
// lo escrito no es válido: se envía igual y el servidor explica el error.
export function cambiosDeGastoFijo(
  antes: DatosGastoFijoTexto,
  despues: DatosGastoFijoTexto,
  nombres: Nombres,
): Cambio[] | null {
  const detalle = despues.detalle.trim();
  const monto = leerMonto(despues.monto);
  const montoAntes = leerMonto(antes.monto);
  const dia = Number(despues.dia);
  if (
    !detalle ||
    !monto.ok ||
    !monto.monto.gt(0) ||
    !montoAntes.ok ||
    !/^\d+$/.test(despues.dia) ||
    dia < 1 ||
    dia > 31 ||
    !(despues.categoriaId in nombres.categorias) ||
    !(despues.cuentaId in nombres.cuentas)
  ) {
    return null;
  }

  return cambiosEntre([
    { campo: "Detalle", antes: antes.detalle, despues: detalle },
    { campo: "Categoría", antes: nombres.categorias[antes.categoriaId] ?? "", despues: nombres.categorias[despues.categoriaId] },
    { campo: "Monto mensual", antes: formatearSoles(montoAntes.monto), despues: formatearSoles(monto.monto) },
    { campo: "Día del mes", antes: String(Number(antes.dia)), despues: String(dia) },
    { campo: "Cuenta", antes: nombres.cuentas[antes.cuentaId] ?? "", despues: nombres.cuentas[despues.cuentaId] },
    { campo: "Lleva IGV", antes: antes.conIgv ? "Sí" : "No", despues: despues.conIgv ? "Sí" : "No" },
  ]);
}
