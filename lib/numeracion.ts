// Las cotizaciones se numeran por año: 001-2027.
export function formatearNumeroCotizacion(numero: number, anio: number): string {
  return `${String(numero).padStart(3, "0")}-${anio}`;
}

export const MAX_NUMERO_INICIAL = 9999;

// El número inicial solo sirve mientras el año no tiene cotizaciones. Con
// cotizaciones, la siguiente es la mayor + 1 y el campo queda bloqueado.
export type Numeracion = {
  bloqueado: boolean;
  siguiente: number;
  // Para mostrarlo tal cual: "001-2027".
  siguienteTexto: string;
  explicacion: string | null;
  vistaPrevia: string;
};

// El número inicial rige solo en el año de arranque; en cualquier otro año
// sin cotizaciones se empieza en 001.
export function numeroInicialVigente(
  numeroInicial: number,
  anioInicial: number | null,
  anio: number,
): number {
  return anioInicial === anio ? numeroInicial : 1;
}

export function resumirNumeracion(entrada: {
  anio: number;
  numeroInicial: number;
  mayorDelAnio: number | null;
}): Numeracion {
  const { anio, numeroInicial, mayorDelAnio } = entrada;
  const bloqueado = mayorDelAnio !== null;
  const siguiente = bloqueado ? mayorDelAnio + 1 : numeroInicial;
  const siguienteTexto = formatearNumeroCotizacion(siguiente, anio);
  return {
    bloqueado,
    siguiente,
    siguienteTexto,
    explicacion: bloqueado
      ? `Ya hay cotizaciones en ${anio}; la siguiente será la ${siguienteTexto}.`
      : null,
    vistaPrevia: `La próxima cotización será la N° ${siguienteTexto}`,
  };
}

// Devuelve el mensaje de error, o null si el número sirve.
export function errorDeNumeroInicial(
  texto: string,
  anio: number,
  mayorDelAnio: number | null,
): string | null {
  const t = texto.trim();
  if (!/^\d+$/.test(t)) return "Escribe un número entero, como 1 o 15";
  const n = Number(t);
  if (n < 1) return "El número inicial debe ser 1 o más";
  if (n > MAX_NUMERO_INICIAL) return `El número inicial no puede pasar de ${MAX_NUMERO_INICIAL}`;
  if (mayorDelAnio !== null && n <= mayorDelAnio) {
    return `Ya existe la cotización ${formatearNumeroCotizacion(mayorDelAnio, anio)}; el número inicial debe ser mayor`;
  }
  return null;
}
