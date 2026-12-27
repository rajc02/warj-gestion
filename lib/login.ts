import { z } from "zod";
import { rucSchema } from "@/lib/ruc";

export const loginSchema = z.object({
  ruc: rucSchema,
  // El tope evita que alguien mande un texto enorme solo para gastar CPU en argon2.
  contrasena: z
    .string()
    .min(1, "Escribe tu contraseña")
    .max(128, "La contraseña es demasiado larga"),
  recordar: z.boolean(),
});

// No dice si falló el RUC o la contraseña, ni si el RUC existe.
export const MENSAJE_CREDENCIALES = "El RUC o la contraseña no son correctos.";

export function mensajeBloqueo(hasta: Date, ahora: Date): string {
  const minutos = Math.max(1, Math.ceil((hasta.getTime() - ahora.getTime()) / 60_000));
  const unidad = minutos === 1 ? "minuto" : "minutos";
  return `Hiciste demasiados intentos. Por seguridad, espera ${minutos} ${unidad} e inténtalo de nuevo.`;
}
