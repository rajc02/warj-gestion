import { z } from "zod";
import type { PrismaClient } from "@/app/generated/prisma/client";
import { ErrorAjustes, esErrorDeReferencia } from "./comun";

export const categoriaSchema = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre de la categoría").max(80, "Máximo 80 caracteres"),
  tipo: z.enum(["gasto", "ingreso"], { error: "Elige el tipo de categoría" }),
});
export type DatosCategoria = z.output<typeof categoriaSchema>;

const CON_USOS = { _count: { select: { gastosFijos: true } } } as const;

// Primero las activas; dentro de cada grupo, gastos antes que ingresos y por nombre.
export async function listarCategorias(db: PrismaClient) {
  return db.categoria.findMany({
    orderBy: [{ activa: "desc" }, { tipo: "asc" }, { nombre: "asc" }],
    include: CON_USOS,
  });
}

export async function obtenerCategoria(db: PrismaClient, id: number) {
  return db.categoria.findUnique({ where: { id }, include: CON_USOS });
}

// Dos categorías del mismo tipo no pueden llamarse igual, sin importar mayúsculas.
// "Otros" puede existir una vez como gasto y otra como ingreso.
async function exigirNombreLibre(db: PrismaClient, datos: DatosCategoria, exceptoId?: number) {
  const repetida = await db.categoria.findFirst({
    where: {
      tipo: datos.tipo,
      nombre: { equals: datos.nombre, mode: "insensitive" },
      ...(exceptoId ? { NOT: { id: exceptoId } } : {}),
    },
    select: { id: true },
  });
  if (repetida) throw new ErrorAjustes("Ya existe una categoría con ese nombre y tipo.");
}

export async function crearCategoria(db: PrismaClient, datos: DatosCategoria) {
  await exigirNombreLibre(db, datos);
  return db.categoria.create({ data: datos });
}

export async function actualizarCategoria(db: PrismaClient, id: number, datos: DatosCategoria) {
  const actual = await obtenerCategoria(db, id);
  if (!actual) throw new ErrorAjustes("La categoría no existe.");
  // Cambiar de gasto a ingreso una categoría ya usada dejaría mal el historial.
  if (actual.tipo !== datos.tipo && describirUsoCategoria(actual._count)) {
    throw new ErrorAjustes("Ya se usó, así que no puedes cambiar su tipo.");
  }
  await exigirNombreLibre(db, datos, id);
  return db.categoria.update({ where: { id }, data: datos });
}

// Una categoría con movimientos se desactiva, no se borra.
export async function cambiarEstadoCategoria(db: PrismaClient, id: number, activa: boolean) {
  if (!(await obtenerCategoria(db, id))) throw new ErrorAjustes("La categoría no existe.");
  await db.categoria.update({ where: { id }, data: { activa } });
}

// Cada módulo nuevo que use categorías (movimientos…) debe sumar aquí su conteo
// y su frase.
export function describirUsoCategoria(usos: { gastosFijos: number }): string | null {
  const partes: string[] = [];
  if (usos.gastosFijos > 0) {
    partes.push(`${usos.gastosFijos} ${usos.gastosFijos === 1 ? "gasto fijo" : "gastos fijos"}`);
  }
  return partes.length ? partes.join(" y ") : null;
}

const MENSAJE_EN_USO = "La categoría ya se usó, así que no se puede eliminar. Puedes desactivarla.";

export async function eliminarCategoria(db: PrismaClient, id: number) {
  const categoria = await obtenerCategoria(db, id);
  if (!categoria) throw new ErrorAjustes("La categoría no existe.");
  if (describirUsoCategoria(categoria._count)) throw new ErrorAjustes(MENSAJE_EN_USO);

  try {
    await db.categoria.delete({ where: { id } });
  } catch (error) {
    if (esErrorDeReferencia(error)) throw new ErrorAjustes(MENSAJE_EN_USO);
    throw error;
  }
}
