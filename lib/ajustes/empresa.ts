import { z } from "zod";
import type { PrismaClient, TipoImagen } from "@/app/generated/prisma/client";
import { rucSchema } from "@/lib/ruc";
import { ErrorAjustes } from "./comun";

export const MAX_IMAGEN_BYTES = 1024 * 1024; // 1 MB

export const empresaSchema = z.object({
  ruc: rucSchema,
  razonSocial: z.string().trim().min(1, "Escribe la razón social").max(200, "Máximo 200 caracteres"),
  direccion: z.string().trim().max(300, "Máximo 300 caracteres"),
  telefono: z.string().trim().max(100, "Máximo 100 caracteres"),
  cuentasTextoPdf: z.string().trim().max(2000, "Máximo 2000 caracteres"),
});
export type DatosEmpresa = z.infer<typeof empresaSchema>;

export async function obtenerEmpresa(db: PrismaClient) {
  return db.empresa.findFirst();
}

// Hay una sola fila de empresa; la base lo garantiza con un índice único.
export async function guardarEmpresa(db: PrismaClient, entrada: unknown): Promise<DatosEmpresa> {
  const datos = empresaSchema.parse(entrada);
  const actual = await db.empresa.findFirst({ select: { id: true } });
  if (actual) {
    await db.empresa.update({ where: { id: actual.id }, data: datos });
  } else {
    await db.empresa.create({ data: datos });
  }
  return datos;
}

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

export async function guardarImagen(db: PrismaClient, tipo: TipoImagen, bytes: Uint8Array) {
  if (bytes.byteLength === 0) throw new ErrorAjustes("Elige una imagen.");
  if (bytes.byteLength > MAX_IMAGEN_BYTES) throw new ErrorAjustes("La imagen pesa más de 1 MB.");
  const mime = detectarTipoImagen(bytes);
  if (!mime) throw new ErrorAjustes("Solo se aceptan imágenes PNG o JPG.");

  const contenido = Uint8Array.from(bytes);
  await db.empresaImagen.upsert({
    where: { tipo },
    create: { tipo, mime, contenido },
    update: { mime, contenido },
  });
}

export async function eliminarImagen(db: PrismaClient, tipo: TipoImagen) {
  await db.empresaImagen.deleteMany({ where: { tipo } });
}

// Sin los bytes: solo sirve para saber si hay imagen y cuándo cambió.
export async function estadoImagenes(db: PrismaClient) {
  return db.empresaImagen.findMany({
    select: { tipo: true, mime: true, actualizadoEn: true },
  });
}

export async function obtenerImagen(db: PrismaClient, tipo: TipoImagen) {
  return db.empresaImagen.findUnique({ where: { tipo } });
}
