import { createHash, randomBytes } from "node:crypto";
import type { PrismaClient, Rol } from "@/app/generated/prisma/client";

// Sin "recordar este equipo" la sesión dura el día; con la casilla, 30 días.
export const DURACION_DIA_MS = 24 * 60 * 60 * 1000;
export const DURACION_RECORDAR_MS = 30 * DURACION_DIA_MS;

export type UsuarioSesion = {
  id: number;
  rucLogin: string;
  nombre: string;
  rol: Rol;
};

export function generarToken(): string {
  return randomBytes(32).toString("base64url");
}

// En la base solo queda el hash: con una copia de la tabla no se puede
// armar una cookie válida.
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function calcularExpiracion(recordar: boolean, ahora: Date): Date {
  const duracion = recordar ? DURACION_RECORDAR_MS : DURACION_DIA_MS;
  return new Date(ahora.getTime() + duracion);
}

export async function crearSesion(
  db: PrismaClient,
  usuarioId: number,
  recordar: boolean,
  ahora: Date = new Date(),
): Promise<{ token: string; expiraEn: Date }> {
  const token = generarToken();
  const expiraEn = calcularExpiracion(recordar, ahora);
  await db.sesion.create({
    data: { usuarioId, tokenHash: hashToken(token), recordar, expiraEn },
  });
  return { token, expiraEn };
}

export async function buscarSesionValida(
  db: PrismaClient,
  token: string,
  ahora: Date = new Date(),
): Promise<UsuarioSesion | null> {
  const sesion = await db.sesion.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      usuario: {
        select: { id: true, rucLogin: true, nombre: true, rol: true, activo: true },
      },
    },
  });
  if (!sesion) return null;

  if (sesion.expiraEn <= ahora || !sesion.usuario.activo) {
    await db.sesion.deleteMany({ where: { id: sesion.id } });
    return null;
  }

  const { id, rucLogin, nombre, rol } = sesion.usuario;
  return { id, rucLogin, nombre, rol };
}

export async function cerrarSesionPorToken(
  db: PrismaClient,
  token: string,
): Promise<void> {
  await db.sesion.deleteMany({ where: { tokenHash: hashToken(token) } });
}

// Al cambiar la contraseña se cierran todas las sesiones, menos la indicada.
// Devuelve cuántas cerró.
export async function cerrarOtrasSesiones(
  // Acepta también una transacción, para cerrarlas junto con otro cambio.
  db: Pick<PrismaClient, "sesion">,
  usuarioId: number,
  conservarToken?: string,
): Promise<number> {
  const { count } = await db.sesion.deleteMany({
    where: {
      usuarioId,
      ...(conservarToken ? { NOT: { tokenHash: hashToken(conservarToken) } } : {}),
    },
  });
  return count;
}

export async function limpiarSesionesExpiradas(
  db: PrismaClient,
  ahora: Date = new Date(),
): Promise<number> {
  const { count } = await db.sesion.deleteMany({
    where: { expiraEn: { lte: ahora } },
  });
  return count;
}
