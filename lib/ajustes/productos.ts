import { z } from "zod";
import type { PrismaClient } from "@/app/generated/prisma/client";
import { leerMonto } from "@/lib/dinero";
import { normalizarSaltos } from "@/lib/texto";
import { ErrorAjustes, esErrorDeReferencia } from "./comun";

export const productoSchema = z.object({
  descripcion: z.string().transform(normalizarSaltos).pipe(z.string().trim().min(1, "Escribe la descripción").max(500, "Máximo 500 caracteres")),
  unidad: z.string().trim().min(1, "Escribe la unidad").max(20, "Máximo 20 caracteres"),
  // Precio sin IGV; el IGV se suma en la cotización.
  precioBase: z.string().transform((texto, ctx) => {
    const r = leerMonto(texto);
    if (!r.ok) {
      ctx.addIssue({ code: "custom", message: r.mensaje });
      return z.NEVER;
    }
    if (r.monto.isNegative()) {
      ctx.addIssue({ code: "custom", message: "El precio no puede ser negativo" });
      return z.NEVER;
    }
    return r.monto.toFixed(2);
  }),
});
export type DatosProducto = z.output<typeof productoSchema>;

export async function listarProductos(db: PrismaClient) {
  return db.producto.findMany({ orderBy: [{ activo: "desc" }, { descripcion: "asc" }, { id: "asc" }] });
}

export async function obtenerProducto(db: PrismaClient, id: number) {
  return db.producto.findUnique({ where: { id } });
}

// Se permite la misma descripción con otra unidad (ej.: por metro y por rollo),
// pero no dos productos idénticos.
async function exigirLibre(db: PrismaClient, datos: DatosProducto, exceptoId?: number) {
  const repetido = await db.producto.findFirst({
    where: {
      descripcion: { equals: datos.descripcion, mode: "insensitive" },
      unidad: { equals: datos.unidad, mode: "insensitive" },
      ...(exceptoId ? { NOT: { id: exceptoId } } : {}),
    },
    select: { id: true },
  });
  if (repetido) throw new ErrorAjustes("Ya existe un producto con esa descripción y unidad.");
}

export async function crearProducto(db: PrismaClient, datos: DatosProducto) {
  await exigirLibre(db, datos);
  return db.producto.create({ data: datos });
}

export async function actualizarProducto(db: PrismaClient, id: number, datos: DatosProducto) {
  if (!(await obtenerProducto(db, id))) throw new ErrorAjustes("El producto no existe.");
  await exigirLibre(db, datos, id);
  return db.producto.update({ where: { id }, data: datos });
}

export async function cambiarEstadoProducto(db: PrismaClient, id: number, activo: boolean) {
  if (!(await obtenerProducto(db, id))) throw new ErrorAjustes("El producto no existe.");
  await db.producto.update({ where: { id }, data: { activo } });
}

const MENSAJE_EN_USO = "El producto ya se usó, así que no se puede eliminar. Puedes desactivarlo.";

// Hoy ninguna tabla referencia productos. Cuando existan los ítems de cotización
// (etapa 3), su clave foránea debe ser RESTRICT y se suma aquí su conteo, como
// en cuentas y categorías: mientras tanto, la base misma es la red de seguridad.
export function describirUsoProducto(): string | null {
  return null;
}

export async function eliminarProducto(db: PrismaClient, id: number) {
  if (!(await obtenerProducto(db, id))) throw new ErrorAjustes("El producto no existe.");
  try {
    await db.producto.delete({ where: { id } });
  } catch (error) {
    if (esErrorDeReferencia(error)) throw new ErrorAjustes(MENSAJE_EN_USO);
    throw error;
  }
}
