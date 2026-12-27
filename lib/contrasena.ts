import { hash, verify } from "@node-rs/argon2";
import { z } from "zod";

// Argon2id con los parámetros mínimos recomendados por OWASP. Se fijan aquí
// para que un cambio de versión de la librería no los modifique sin avisar.
const OPCIONES = { memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export const contrasenaSchema = z
  .string()
  .min(10, "La contraseña debe tener al menos 10 caracteres")
  .max(128, "La contraseña no puede pasar de 128 caracteres");

export function hashearContrasena(contrasena: string): Promise<string> {
  return hash(contrasena, OPCIONES);
}

// Un hash corrupto o de otro formato cuenta como contraseña incorrecta.
export async function verificarContrasena(
  hashGuardado: string,
  contrasena: string,
): Promise<boolean> {
  try {
    return await verify(hashGuardado, contrasena);
  } catch {
    return false;
  }
}
