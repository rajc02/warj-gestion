export const MAX_CONTADOR = 1000;

// Devuelve el mensaje de error, o null si es un entero de 0 a 1000.
export function errorDeContador(texto: string): string | null {
  const t = texto.trim();
  if (!/^\d+$/.test(t)) return "Escribe un número entero, como 120";
  if (Number(t) > MAX_CONTADOR) return `El máximo del plan gratuito es ${MAX_CONTADOR.toLocaleString("en-US")}`;
  return null;
}
