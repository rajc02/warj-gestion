import { z } from "zod";

const PESOS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
// 10: persona natural, 15/16/17: otros, 20: persona jurídica.
const PREFIJOS_VALIDOS = ["10", "15", "16", "17", "20"];

export const LARGO_RUC = 11;

// Quita espacios y guiones que se cuelan al copiar el RUC de otro documento.
export function normalizarRuc(valor: string): string {
  return valor.replace(/[\s-]/g, "");
}

// Dígito verificador de SUNAT (módulo 11): 11 - (suma mod 11), y
// 10 pasa a 0 y 11 pasa a 1.
function digitoVerificador(base: string): number {
  const suma = [...base].reduce(
    (acumulado, cifra, i) => acumulado + Number(cifra) * PESOS[i],
    0,
  );
  const resultado = 11 - (suma % 11);
  return resultado >= 10 ? resultado - 10 : resultado;
}

export function esRucValido(valor: string): boolean {
  const ruc = normalizarRuc(valor);
  if (!/^\d{11}$/.test(ruc)) return false;
  if (!PREFIJOS_VALIDOS.includes(ruc.slice(0, 2))) return false;
  return digitoVerificador(ruc.slice(0, 10)) === Number(ruc[10]);
}

// Para formularios y acciones del servidor: devuelve el RUC ya normalizado.
export const rucSchema = z
  .string()
  .transform(normalizarRuc)
  .refine((v) => /^\d{11}$/.test(v), "El RUC debe tener 11 dígitos")
  .refine(esRucValido, "El RUC no es válido");
