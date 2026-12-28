import type { PrismaClient } from "@/app/generated/prisma/client";
import { consultarDocumento, type ResultadoConsulta } from "./consulta";
import { contarConsultasDelMes, LIMITE_MENSUAL_APISPERU } from "./estado";
import type { TipoDoc } from "@/lib/clientes/documento";

export const MENSAJE_LIMITE = `Ya usaste las ${LIMITE_MENSUAL_APISPERU.toLocaleString("en-US")} consultas gratuitas de este mes.`;

// Consulta y deja constancia para el contador mensual de Ajustes. Con el límite
// alcanzado ya no consulta: así el plan gratuito no se pasa de largo.
export async function consultarRegistrando(
  db: PrismaClient,
  entrada: { tipo: TipoDoc; numero: string; token: string | undefined; buscar?: typeof fetch },
  ahora: Date = new Date(),
): Promise<ResultadoConsulta> {
  // Sin token no hay consulta posible, así que tampoco cuenta.
  if (!entrada.token?.trim()) return consultarDocumento(entrada);

  const { usadas } = await contarConsultasDelMes(db, ahora);
  if (usadas >= LIMITE_MENSUAL_APISPERU) return { ok: false, motivo: "limite", mensaje: MENSAJE_LIMITE };

  // Se cuenta antes de consultar: si la respuesta se pierde, igual pudo gastarse.
  await db.consultaApisperu.create({ data: { tipo: entrada.tipo, creadoEn: ahora } });
  return consultarDocumento(entrada);
}
