import type { PrismaClient } from "@/app/generated/prisma/client";
import { errorDeNumeroInicial, numeroInicialVigente } from "@/lib/numeracion";
import { ErrorAjustes, ErrorDeCampo } from "./comun";
import type { ValoresCotizacion } from "./cotizacion-valores";

export { valoresCotizacionSchema, type ValoresCotizacion } from "./cotizacion-valores";

export async function obtenerAjustesCotizacion(db: PrismaClient) {
  const e = await db.empresa.findFirst({
    select: {
      cotizacionNumeroInicial: true,
      cotizacionAnioInicial: true,
      cotizacionEntrega: true,
      cotizacionFormaPago: true,
      cotizacionValidezDias: true,
      cotizacionObservaciones: true,
    },
  });
  return {
    numeroInicial: e?.cotizacionNumeroInicial ?? 1,
    anioInicial: e?.cotizacionAnioInicial ?? null,
    entrega: e?.cotizacionEntrega ?? "",
    formaPago: e?.cotizacionFormaPago ?? "",
    validezDias: e?.cotizacionValidezDias ?? null,
    observaciones: e?.cotizacionObservaciones ?? "",
  };
}

// El número más alto ya emitido en ese año, o null si no hay cotizaciones.
// Aún no existe la tabla de cotizaciones (Etapa 3): cuando exista, esta
// función hace la consulta y el bloqueo del número inicial se activa solo.
export async function mayorNumeroDelAnio(db: PrismaClient, anio: number): Promise<number | null> {
  void db;
  void anio;
  return null;
}

async function idEmpresa(db: PrismaClient): Promise<number> {
  const empresa = await db.empresa.findFirst({ select: { id: true } });
  if (!empresa) throw new ErrorAjustes("Primero completa los datos de la empresa.");
  return empresa.id;
}

// El número inicial solo se puede cambiar mientras el año no tiene cotizaciones.
export async function guardarNumeroInicial(
  db: PrismaClient,
  entrada: { numero: string; anio: number; mayorDelAnio: number | null },
): Promise<number> {
  const { numero, anio, mayorDelAnio } = entrada;
  const id = await idEmpresa(db);
  const ajustes = await obtenerAjustesCotizacion(db);
  // Lo que rige hoy: en un año distinto al de arranque, 1.
  const actual = numeroInicialVigente(ajustes.numeroInicial, ajustes.anioInicial, anio);

  const error = errorDeNumeroInicial(numero, anio, mayorDelAnio);
  if (error && !(mayorDelAnio !== null && Number(numero) === actual)) throw new ErrorDeCampo("numeroInicial", error);
  const n = Number(numero);
  if (mayorDelAnio !== null) {
    // Sin cambio no hay nada que rechazar; con cambio, el campo está bloqueado.
    if (n === actual) return n;
    throw new ErrorDeCampo("numeroInicial", `Ya hay cotizaciones en ${anio}; el número inicial ya no se puede cambiar.`);
  }
  // El número se guarda junto con el año al que corresponde.
  await db.empresa.update({ where: { id }, data: { cotizacionNumeroInicial: n, cotizacionAnioInicial: anio } });
  return n;
}

export async function guardarValoresCotizacion(db: PrismaClient, datos: ValoresCotizacion) {
  const id = await idEmpresa(db);
  await db.empresa.update({
    where: { id },
    data: {
      cotizacionEntrega: datos.entrega,
      cotizacionFormaPago: datos.formaPago,
      cotizacionValidezDias: datos.validezDias,
      cotizacionObservaciones: datos.observaciones,
    },
  });
}
