import { z } from "zod";
import type { PrismaClient } from "@/app/generated/prisma/client";
import { leerMonto } from "@/lib/dinero";
import { ErrorAjustes, ErrorDeCampo, esErrorDeReferencia } from "./comun";

const entero = (mensaje: string) => z.string().regex(/^\d+$/, mensaje).transform(Number);

export const gastoFijoSchema = z.object({
  detalle: z.string().trim().min(1, "Escribe el detalle").max(120, "Máximo 120 caracteres"),
  categoriaId: entero("Elige una categoría"),
  // Lo que se paga cada mes. Con IGV es el total pagado, no la base.
  monto: z.string().transform((texto, ctx) => {
    const r = leerMonto(texto);
    if (!r.ok) {
      ctx.addIssue({ code: "custom", message: r.mensaje });
      return z.NEVER;
    }
    if (!r.monto.gt(0)) {
      ctx.addIssue({ code: "custom", message: "El monto debe ser mayor que 0" });
      return z.NEVER;
    }
    return r.monto.toFixed(2);
  }),
  dia: z
    .string()
    .regex(/^\d+$/, "Escribe un día entre 1 y 31")
    .transform(Number)
    .refine((d) => d >= 1 && d <= 31, "Escribe un día entre 1 y 31"),
  cuentaId: entero("Elige una cuenta"),
  conIgv: z.boolean(),
});
export type DatosGastoFijo = z.output<typeof gastoFijoSchema>;

const CON_RELACIONES = {
  categoria: { select: { nombre: true, activa: true } },
  cuenta: { select: { nombre: true, activa: true } },
} as const;

// Un gasto fijo sigue existiendo aunque su categoría o cuenta se desactive
// después. En vez de fallar en silencio al generarlo, la tabla lo avisa.
export function avisosDeGastoFijo(g: {
  categoria: { activa: boolean };
  cuenta: { activa: boolean };
}): string[] {
  const avisos: string[] = [];
  if (!g.categoria.activa) avisos.push("La categoría está inactiva");
  if (!g.cuenta.activa) avisos.push("La cuenta está inactiva");
  return avisos;
}

export async function listarGastosFijos(db: PrismaClient) {
  return db.gastoFijo.findMany({
    orderBy: [{ activo: "desc" }, { dia: "asc" }, { detalle: "asc" }, { id: "asc" }],
    include: CON_RELACIONES,
  });
}

export async function obtenerGastoFijo(db: PrismaClient, id: number) {
  return db.gastoFijo.findUnique({ where: { id } });
}

// Solo se pueden elegir categorías de gasto y cuentas activas. Al editar, se
// permite conservar la que ya tenía aunque se haya desactivado después.
async function exigirOpcionesValidas(db: PrismaClient, datos: DatosGastoFijo, actual?: { categoriaId: number; cuentaId: number }) {
  const categoria = await db.categoria.findUnique({ where: { id: datos.categoriaId } });
  if (!categoria) throw new ErrorDeCampo("categoriaId", "Elige una categoría");
  if (categoria.tipo !== "gasto") throw new ErrorDeCampo("categoriaId", "Elige una categoría de tipo gasto");
  if (!categoria.activa && actual?.categoriaId !== categoria.id) {
    throw new ErrorDeCampo("categoriaId", "Esa categoría está inactiva. Elige otra.");
  }

  const cuenta = await db.cuenta.findUnique({ where: { id: datos.cuentaId } });
  if (!cuenta) throw new ErrorDeCampo("cuentaId", "Elige una cuenta");
  if (!cuenta.activa && actual?.cuentaId !== cuenta.id) {
    throw new ErrorDeCampo("cuentaId", "Esa cuenta está inactiva. Elige otra.");
  }
}

export async function crearGastoFijo(db: PrismaClient, datos: DatosGastoFijo) {
  await exigirOpcionesValidas(db, datos);
  return db.gastoFijo.create({ data: datos });
}

export async function actualizarGastoFijo(db: PrismaClient, id: number, datos: DatosGastoFijo) {
  const actual = await obtenerGastoFijo(db, id);
  if (!actual) throw new ErrorAjustes("El gasto fijo no existe.");
  await exigirOpcionesValidas(db, datos, actual);
  return db.gastoFijo.update({ where: { id }, data: datos });
}

export async function cambiarEstadoGastoFijo(db: PrismaClient, id: number, activo: boolean) {
  if (!(await obtenerGastoFijo(db, id))) throw new ErrorAjustes("El gasto fijo no existe.");
  await db.gastoFijo.update({ where: { id }, data: { activo } });
}

const MENSAJE_EN_USO = "El gasto fijo ya se usó, así que no se puede eliminar. Puedes desactivarlo.";

// Hoy nada referencia a los gastos fijos. Cuando "generar los gastos del mes"
// (etapa 4) cree movimientos con fijo_id, su clave foránea debe ser RESTRICT y se
// suma aquí su conteo, como en cuentas y categorías.
export function describirUsoGastoFijo(): string | null {
  return null;
}

export async function eliminarGastoFijo(db: PrismaClient, id: number) {
  if (!(await obtenerGastoFijo(db, id))) throw new ErrorAjustes("El gasto fijo no existe.");
  try {
    await db.gastoFijo.delete({ where: { id } });
  } catch (error) {
    if (esErrorDeReferencia(error)) throw new ErrorAjustes(MENSAJE_EN_USO);
    throw error;
  }
}
