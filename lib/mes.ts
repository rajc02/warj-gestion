const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Setiembre", "Octubre", "Noviembre", "Diciembre",
];

// Un mes se escribe como "2026-12" (año-mes), igual en la dirección y en el código.
export function esMes(valor: unknown): valor is string {
  return typeof valor === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(valor);
}

// El mes actual se toma de la hora de Lima: a las 21:00 del último día
// del mes, en UTC ya sería el mes siguiente.
export function mesActualEnLima(ahora: Date): string {
  return ahora
    .toLocaleDateString("en-CA", { timeZone: "America/Lima" })
    .slice(0, 7);
}

function desplazar(mes: string, delta: number): string {
  const [anio, numero] = mes.split("-").map(Number);
  const total = anio * 12 + (numero - 1) + delta;
  const nuevoAnio = Math.floor(total / 12);
  const nuevoMes = (total % 12) + 1;
  return `${String(nuevoAnio).padStart(4, "0")}-${String(nuevoMes).padStart(2, "0")}`;
}

export const mesAnterior = (mes: string) => desplazar(mes, -1);
export const mesSiguiente = (mes: string) => desplazar(mes, 1);

export function etiquetaMes(mes: string): string {
  const [anio, numero] = mes.split("-").map(Number);
  return `${MESES[numero - 1]} ${anio}`;
}

// Un valor ausente o inválido en la dirección cae en el mes actual.
export function resolverMes(valor: unknown, ahora: Date): string {
  const candidato = Array.isArray(valor) ? valor[0] : valor;
  return esMes(candidato) ? candidato : mesActualEnLima(ahora);
}
