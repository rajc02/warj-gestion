import { z } from "zod";
import type { PrismaClient } from "@/app/generated/prisma/client";
import { leerMonto } from "@/lib/dinero";
import { leerFechaIso } from "@/lib/fechas";
import { ErrorAjustes, esErrorDeReferencia } from "./comun";

const FECHA_MINIMA = new Date("2000-01-01T00:00:00.000Z");

export const cuentaSchema = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre de la cuenta").max(80, "Máximo 80 caracteres"),
  tipo: z.enum(["banco", "caja"], { error: "Elige el tipo de cuenta" }),
  saldoInicial: z.string().transform((texto, ctx) => {
    const r = leerMonto(texto);
    if (!r.ok) {
      ctx.addIssue({ code: "custom", message: r.mensaje });
      return z.NEVER;
    }
    return r.monto.toFixed(2);
  }),
  fechaSaldoInicial: z.string().transform((texto, ctx) => {
    const fecha = leerFechaIso(texto);
    if (!fecha || fecha < FECHA_MINIMA) {
      ctx.addIssue({ code: "custom", message: "Elige una fecha válida" });
      return z.NEVER;
    }
    return fecha;
  }),
});
export type DatosCuenta = z.output<typeof cuentaSchema>;

export async function listarCuentas(db: PrismaClient) {
  return db.cuenta.findMany({
    orderBy: [{ activa: "desc" }, { id: "asc" }],
    // Cuántas veces se usó: decide si se puede eliminar o solo desactivar.
    include: { _count: { select: { gastosFijos: true } } },
  });
}

export async function obtenerCuenta(db: PrismaClient, id: number) {
  return db.cuenta.findUnique({ where: { id } });
}

// Dos cuentas no pueden llamarse igual, sin importar mayúsculas ("bcp" = "BCP").
async function exigirNombreLibre(db: PrismaClient, nombre: string, exceptoId?: number) {
  const repetida = await db.cuenta.findFirst({
    where: {
      nombre: { equals: nombre, mode: "insensitive" },
      ...(exceptoId ? { NOT: { id: exceptoId } } : {}),
    },
    select: { id: true },
  });
  if (repetida) throw new ErrorAjustes("Ya existe una cuenta con ese nombre.");
}

export async function crearCuenta(db: PrismaClient, datos: DatosCuenta) {
  await exigirNombreLibre(db, datos.nombre);
  return db.cuenta.create({ data: datos });
}

export async function actualizarCuenta(db: PrismaClient, id: number, datos: DatosCuenta) {
  if (!(await obtenerCuenta(db, id))) throw new ErrorAjustes("La cuenta no existe.");
  await exigirNombreLibre(db, datos.nombre, id);
  return db.cuenta.update({ where: { id }, data: datos });
}

// Las cuentas no se borran: tendrán movimientos. Se desactivan.
export async function cambiarEstadoCuenta(db: PrismaClient, id: number, activa: boolean) {
  if (!(await obtenerCuenta(db, id))) throw new ErrorAjustes("La cuenta no existe.");
  await db.cuenta.update({ where: { id }, data: { activa } });
}

// Cada módulo nuevo que referencie cuentas (movimientos, transferencias…) debe
// sumar aquí su conteo y su frase.
export function describirUsoCuenta(usos: { gastosFijos: number }): string | null {
  const partes: string[] = [];
  if (usos.gastosFijos > 0) {
    partes.push(`${usos.gastosFijos} ${usos.gastosFijos === 1 ? "gasto fijo" : "gastos fijos"}`);
  }
  return partes.length ? partes.join(" y ") : null;
}

const MENSAJE_EN_USO = "La cuenta ya se usó, así que no se puede eliminar. Puedes desactivarla.";

// Solo se elimina una cuenta que nunca se usó. Si ya tiene movimientos o
// referencias, el historial se rompería: ahí solo se desactiva.
export async function eliminarCuenta(db: PrismaClient, id: number) {
  const cuenta = await db.cuenta.findUnique({
    where: { id },
    include: { _count: { select: { gastosFijos: true } } },
  });
  if (!cuenta) throw new ErrorAjustes("La cuenta no existe.");
  if (describirUsoCuenta(cuenta._count)) throw new ErrorAjustes(MENSAJE_EN_USO);

  try {
    await db.cuenta.delete({ where: { id } });
  } catch (error) {
    if (esErrorDeReferencia(error)) throw new ErrorAjustes(MENSAJE_EN_USO);
    throw error;
  }
}
