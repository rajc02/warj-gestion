import Decimal from "decimal.js";

// Clon aislado: el redondeo "mitad hacia arriba" no depende de la
// configuración global de decimal.js ni de lo que cambie otro módulo.
const D = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_UP });

export type Monto = Decimal;
// Los montos entran como texto o Decimal; `number` queda fuera a propósito
// porque 0.1 + 0.2 en coma flotante ya no es 0.3.
export type EntradaMonto = string | Decimal;

export const TASA_IGV = new D("0.18");
const DIVISOR_CON_IGV = new D("1.18");

export function aMonto(valor: EntradaMonto): Monto {
  const monto = new D(valor);
  if (!monto.isFinite()) {
    throw new Error("El monto no es un número válido");
  }
  return monto;
}

export function redondear(valor: EntradaMonto): Monto {
  return aMonto(valor).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

export type TotalesVenta = {
  subtotal: Monto;
  igv: Monto;
  total: Monto;
};

// Única función del IGV de ventas: igv = round(subtotal * 0.18, 2).
export function calcularIgv(subtotal: EntradaMonto): Monto {
  return redondear(aMonto(subtotal).times(TASA_IGV));
}

export function calcularTotales(subtotal: EntradaMonto): TotalesVenta {
  const base = redondear(subtotal);
  const igv = calcularIgv(base);
  return { subtotal: base, igv, total: base.plus(igv) };
}

export type DesgloseGasto = {
  base: Monto;
  igv: Monto;
  total: Monto;
};

// Un gasto "con IGV" guarda el total pagado: base = round(total / 1.18, 2)
// e igv = total - base, para que base + igv sea siempre el total exacto.
export function desglosarGastoConIgv(totalPagado: EntradaMonto): DesgloseGasto {
  const total = redondear(totalPagado);
  const base = redondear(total.div(DIVISOR_CON_IGV));
  return { base, igv: total.minus(base), total };
}
