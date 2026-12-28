import type { PrismaClient } from "@/app/generated/prisma/client";
import { ErrorDeCampo } from "@/lib/comun/formulario";
import { etiquetaMes, mesActualEnLima } from "@/lib/mes";
import { errorDeContador } from "./contador";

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

// El total del mes: si hubo un ajuste a mano, lo que dijo el panel de APIsPERU más
// las consultas registradas después del ajuste; si no, todas las del mes.
export async function contarConsultasDelMes(db: PrismaClient, ahora: Date) {
  const mes = mesActualEnLima(ahora);
  const { desde, hasta } = limitesDelMes(mes);
  const ajuste = await db.ajusteConsultasApisperu.findUnique({ where: { mes } });
  const usadas = ajuste
    ? ajuste.usadas +
      (await db.consultaApisperu.count({ where: { creadoEn: { gt: ajuste.ajustadoEn, gte: desde, lt: hasta } } }))
    : await db.consultaApisperu.count({ where: { creadoEn: { gte: desde, lt: hasta } } });
  return {
    usadas,
    limite: LIMITE_MENSUAL_APISPERU,
    mes: nombreDelMes(mes),
    ajustadoEn: ajuste?.ajustadoEn ?? null,
  };
}

// Corrige el contador del mes en curso con lo que muestra el panel de APIsPERU.
// Guarda un ajuste, no consultas inventadas: así el historial real no se toca.
export async function ajustarContadorDelMes(db: PrismaClient, texto: string, ahora: Date) {
  const error = errorDeContador(texto);
  if (error) throw new ErrorDeCampo("usadas", error);
  const mes = mesActualEnLima(ahora);
  const antes = (await contarConsultasDelMes(db, ahora)).usadas;
  const despues = Number(texto.trim());
  await db.ajusteConsultasApisperu.upsert({
    where: { mes },
    create: { mes, usadas: despues, ajustadoEn: ahora },
    update: { usadas: despues, ajustadoEn: ahora },
  });
  return { antes, despues };
}
