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

// Monto máximo que cabe en Decimal(12,2): 9,999,999,999.99.
const LIMITE_MONTO = new D("10000000000");

export type ResultadoMonto =
  | { ok: true; monto: Monto }
  | { ok: false; mensaje: string };

// Lee un monto escrito por una persona. Es estricto a propósito: "1234,50"
// podría ser mil doscientos o un decimal, así que no se adivina. Acepta
// "1250", "1250.5", "1,250.50", "S/ 1,250.50" y negativos ("-300").
export function leerMonto(texto: string): ResultadoMonto {
  const limpio = texto.trim().replace(/^(-?)\s*S\/\.?\s*/i, "$1").replace(/\s+/g, "");
  if (limpio === "" || limpio === "-") return { ok: false, mensaje: "Escribe el monto" };

  if (/^-?\d+,\d{1,2}$/.test(limpio)) {
    return { ok: false, mensaje: "Usa punto para los decimales, por ejemplo 1250.50" };
  }
  if (/^-?(\d{1,3}(,\d{3})+|\d+)\.\d{3,}$/.test(limpio)) {
    return { ok: false, mensaje: "Usa como máximo 2 decimales" };
  }
  if (!/^-?(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(limpio)) {
    return { ok: false, mensaje: "Escribe un monto válido, por ejemplo 1,250.50" };
  }

  const monto = new D(limpio.replace(/,/g, ""));
  if (monto.abs().gte(LIMITE_MONTO)) {
    return { ok: false, mensaje: "El monto es demasiado grande" };
  }
  return { ok: true, monto: monto.toDecimalPlaces(2) };
}

// "S/ 1,250.50"; los negativos van como "-S/ 1,250.50".
export function formatearSoles(valor: EntradaMonto): string {
  const monto = redondear(valor);
  const [entero, decimales] = monto.abs().toFixed(2).split(".");
  const conMiles = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${monto.isNegative() && !monto.isZero() ? "-" : ""}S/ ${conMiles}.${decimales}`;
}
