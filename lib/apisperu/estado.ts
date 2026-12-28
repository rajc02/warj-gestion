import type { PrismaClient } from "@/app/generated/prisma/client";
import { etiquetaMes, mesActualEnLima } from "@/lib/mes";

export const LIMITE_MENSUAL_APISPERU = 1000;

export type EstadoToken = { configurado: boolean; finales: string | null };

// Del token solo se muestran los últimos caracteres, y nunca más de la cuarta
// parte: así un token corto no queda casi entero a la vista.
export function estadoDelToken(token: string | undefined): EstadoToken {
  const limpio = token?.trim() ?? "";
  if (!limpio) return { configurado: false, finales: null };
  const cuantos = Math.min(4, Math.floor(limpio.length / 4));
  return { configurado: true, finales: cuantos > 0 ? limpio.slice(-cuantos) : null };
}

// Lima es UTC-5 todo el año (no tiene horario de verano).
function limitesDelMes(mes: string): { desde: Date; hasta: Date } {
  const [anio, numero] = mes.split("-").map(Number);
  return {
    desde: new Date(Date.UTC(anio, numero - 1, 1, 5)),
    hasta: new Date(Date.UTC(anio, numero, 1, 5)),
  };
}

// "diciembre", sin año: el contador se explica con el mes en curso.
export function nombreDelMes(mes: string): string {
  return etiquetaMes(mes).split(" ")[0].toLowerCase();
}

export async function contarConsultasDelMes(db: PrismaClient, ahora: Date) {
  const mes = mesActualEnLima(ahora);
  const { desde, hasta } = limitesDelMes(mes);
  const usadas = await db.consultaApisperu.count({ where: { creadoEn: { gte: desde, lt: hasta } } });
  return { usadas, limite: LIMITE_MENSUAL_APISPERU, mes: nombreDelMes(mes) };
}
