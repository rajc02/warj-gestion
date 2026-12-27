"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { ErrorAjustes, ErrorDeCampo, SOLO_LECTURA, erroresDeZod, type EstadoForm } from "@/lib/ajustes/comun";
import {
  guardarNumeroInicial,
  guardarValoresCotizacion,
  mayorNumeroDelAnio,
  valoresCotizacionSchema,
} from "@/lib/ajustes/cotizacion";
import { hoyEnLima } from "@/lib/instalacion";
import { exigirSesion } from "@/lib/sesion";

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "");

export async function guardarNumeracion(_: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };

  const valores = { numeroInicial: texto(formData, "numeroInicial") };
  const anio = hoyEnLima(new Date()).getUTCFullYear();
  try {
    await guardarNumeroInicial(db, {
      numero: valores.numeroInicial,
      anio,
      // Se vuelve a consultar aquí: la pantalla pudo quedar abierta mientras se emitía una cotización.
      mayorDelAnio: await mayorNumeroDelAnio(db, anio),
    });
  } catch (error) {
    if (error instanceof ErrorDeCampo) return { errores: { [error.campo]: error.message }, valores };
    if (error instanceof ErrorAjustes) return { error: error.message, valores };
    throw error;
  }
  revalidatePath("/ajustes/cotizacion");
  return { ok: "Número inicial guardado." };
}

export async function guardarValoresPorDefecto(_: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };

  const valores = {
    entrega: texto(formData, "entrega"),
    formaPago: texto(formData, "formaPago"),
    validezDias: texto(formData, "validezDias"),
    observaciones: texto(formData, "observaciones"),
  };
  const validado = valoresCotizacionSchema.safeParse(valores);
  if (!validado.success) return { errores: erroresDeZod(validado.error), valores };

  try {
    await guardarValoresCotizacion(db, validado.data);
  } catch (error) {
    if (error instanceof ErrorAjustes) return { error: error.message, valores };
    throw error;
  }
  revalidatePath("/ajustes/cotizacion");
  return { ok: "Valores por defecto guardados." };
}
