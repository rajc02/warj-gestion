import { z } from "zod";
import type { PrismaClient, TipoImagen } from "@/app/generated/prisma/client";
import { rucSchema } from "@/lib/ruc";
import { normalizarSaltos } from "@/lib/texto";
import { validarImagen } from "@/lib/imagen";
import { ErrorAjustes } from "./comun";

// Se reexportan para quien ya los importaba desde aquí.
export { MAX_IMAGEN_BYTES, detectarTipoImagen } from "@/lib/imagen";

export const empresaSchema = z.object({
  ruc: rucSchema,
  razonSocial: z.string().trim().min(1, "Escribe la razón social").max(200, "Máximo 200 caracteres"),
  direccion: z.string().trim().max(300, "Máximo 300 caracteres"),
  telefono: z.string().trim().max(100, "Máximo 100 caracteres"),
  cuentasTextoPdf: z.string().transform(normalizarSaltos).pipe(z.string().trim().max(2000, "Máximo 2000 caracteres")),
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

export async function guardarImagen(db: PrismaClient, tipo: TipoImagen, bytes: Uint8Array) {
  const validada = validarImagen(bytes.byteLength, bytes);
  if (!validada.ok) throw new ErrorAjustes(validada.mensaje);
  const { mime } = validada;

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
