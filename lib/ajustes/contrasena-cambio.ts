// Reglas del cambio de contraseña sin dependencias del servidor, para que el
// formulario las use antes de pedir confirmación y el servidor las repita.
export const MIN_CONTRASENA = 10;
export const MAX_CONTRASENA = 128;

export type DatosCambioContrasena = { actual: string; nueva: string; repetir: string };

// Mensaje por campo; vacío si todo está bien.
export function erroresDeCambioContrasena(d: DatosCambioContrasena): Record<string, string> {
  const errores: Record<string, string> = {};
  if (!d.actual) errores.actual = "Escribe tu contraseña actual";
  if (d.nueva.length < MIN_CONTRASENA) {
    errores.nueva = `La contraseña debe tener al menos ${MIN_CONTRASENA} caracteres`;
  } else if (d.nueva.length > MAX_CONTRASENA) {
    errores.nueva = `La contraseña no puede pasar de ${MAX_CONTRASENA} caracteres`;
  } else if (d.actual && d.nueva === d.actual) {
    errores.nueva = "La contraseña nueva debe ser distinta de la actual";
  }
  if (!d.repetir) errores.repetir = "Repite la contraseña nueva";
  else if (d.nueva !== d.repetir) errores.repetir = "Las contraseñas no coinciden";
  return errores;
}
