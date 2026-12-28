import { esRucValido, normalizarRuc } from "@/lib/ruc";

export type TipoDoc = "ruc" | "dni";

export type DocumentoLeido =
  | { ok: true; tipo: TipoDoc; numero: string }
  | { ok: false; mensaje: string };

export const ETIQUETA_DOC: Record<TipoDoc, string> = { ruc: "RUC", dni: "DNI" };

// 8 dígitos es un DNI; 11 es un RUC y debe pasar el dígito verificador.
export function leerDocumento(texto: string): DocumentoLeido {
  const numero = normalizarRuc(texto);
  if (numero === "") return { ok: false, mensaje: "Escribe un RUC de 11 dígitos o un DNI de 8." };
  if (!/^\d+$/.test(numero)) return { ok: false, mensaje: "El documento solo lleva números." };
  if (numero.length === 8) return { ok: true, tipo: "dni", numero };
  if (numero.length === 11) {
    return esRucValido(numero)
      ? { ok: true, tipo: "ruc", numero }
      : { ok: false, mensaje: "El RUC no es válido: revisa los números (el último es un dígito verificador)." };
  }
  return { ok: false, mensaje: "Un RUC tiene 11 dígitos y un DNI, 8." };
}

const PALABRAS_SIN_INICIAL = new Set(["de", "del", "la", "las", "los", "y", "e", "el"]);
// Formas legales al final del nombre de una empresa: no aportan a las iniciales.
const FORMAS_LEGALES = new Set(["sac", "sa", "srl", "eirl", "sas", "sucursal", "ltda"]);

// Dos letras para el círculo del cliente: "Minera Cerro Azul S.A.C." → "MC".
export function iniciales(nombre: string): string {
  const palabras = nombre.split(/\s+/).filter(Boolean);
  const claves = palabras.filter((p) => {
    const limpia = claveDeBusqueda(p).replace(/[^a-z0-9]/g, "");
    return limpia !== "" && !PALABRAS_SIN_INICIAL.has(limpia) && !FORMAS_LEGALES.has(limpia);
  });
  const usar = claves.length > 0 ? claves : palabras;
  const letras = usar
    .slice(0, 2)
    .map((p) => p.replace(/[^\p{L}\p{N}]/gu, "").charAt(0))
    .join("");
  return (letras || "?").toLocaleUpperCase("es-PE");
}

// Clave para buscar sin importar mayúsculas ni tildes.
export function claveDeBusqueda(texto: string): string {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}
