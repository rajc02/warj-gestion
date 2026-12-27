export const MAX_IMAGEN_BYTES = 1024 * 1024; // 1 MB

const FIRMA_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const FIRMA_JPEG = [0xff, 0xd8, 0xff];

const empieza = (bytes: Uint8Array, firma: number[]) => firma.every((b, i) => bytes[i] === b);

// El tipo se deduce del contenido, no del nombre ni del tipo que declara el
// navegador: un archivo renombrado a .png no pasa.
export function detectarTipoImagen(bytes: Uint8Array): "image/png" | "image/jpeg" | null {
  if (empieza(bytes, FIRMA_PNG)) return "image/png";
  if (empieza(bytes, FIRMA_JPEG)) return "image/jpeg";
  return null;
}

export type ResultadoImagen = { ok: true; mime: "image/png" | "image/jpeg" } | { ok: false; mensaje: string };

// Las mismas reglas corren en el navegador (antes de mostrar la vista previa) y
// en el servidor (que es quien manda). Para el tipo basta con leer el inicio.
export function validarImagen(tamano: number, inicio: Uint8Array): ResultadoImagen {
  if (tamano === 0) return { ok: false, mensaje: "El archivo está vacío." };
  if (tamano > MAX_IMAGEN_BYTES) return { ok: false, mensaje: "La imagen pesa más de 1 MB." };
  const mime = detectarTipoImagen(inicio);
  if (!mime) return { ok: false, mensaje: "Solo se aceptan imágenes PNG o JPG." };
  return { ok: true, mime };
}
