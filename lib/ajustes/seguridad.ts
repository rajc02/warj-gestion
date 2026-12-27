import { z } from "zod";
import type { PrismaClient } from "@/app/generated/prisma/client";
import { hashearContrasena, verificarContrasena } from "@/lib/contrasena";
import { cerrarOtrasSesiones } from "@/lib/sesion-db";
import { ErrorAjustes, ErrorDeCampo } from "./comun";
import { erroresDeCambioContrasena } from "./contrasena-cambio";

// Las reglas viven en un archivo sin dependencias del servidor para que el
// formulario también pueda usarlas.
export const cambioContrasenaSchema = z
  .object({ actual: z.string(), nueva: z.string(), repetir: z.string() })
  .superRefine((d, ctx) => {
    for (const [campo, message] of Object.entries(erroresDeCambioContrasena(d))) {
      ctx.addIssue({ code: "custom", path: [campo], message });
    }
  });
export type CambioContrasena = z.output<typeof cambioContrasenaSchema>;

// Cambia el hash y cierra las demás sesiones en un solo paso: si falla una cosa,
// no queda la otra a medias. La sesión desde la que se cambia sigue abierta.
export async function cambiarContrasena(
  db: PrismaClient,
  usuarioId: number,
  datos: CambioContrasena,
  tokenActual: string | undefined,
): Promise<{ sesionesCerradas: number }> {
  const usuario = await db.usuario.findUnique({ where: { id: usuarioId } });
  if (!usuario || !usuario.activo) throw new ErrorAjustes("No se encontró tu usuario.");
  if (!(await verificarContrasena(usuario.hashContrasena, datos.actual))) {
    throw new ErrorDeCampo("actual", "La contraseña actual no es correcta");
  }

  const hash = await hashearContrasena(datos.nueva);
  const sesionesCerradas = await db.$transaction(async (tx) => {
    await tx.usuario.update({ where: { id: usuarioId }, data: { hashContrasena: hash } });
    return cerrarOtrasSesiones(tx, usuarioId, tokenActual);
  });
  return { sesionesCerradas };
}

export async function obtenerUltimoAcceso(db: PrismaClient, usuarioId: number): Promise<Date | null> {
  const u = await db.usuario.findUnique({ where: { id: usuarioId }, select: { ultimoAcceso: true } });
  return u?.ultimoAcceso ?? null;
}
