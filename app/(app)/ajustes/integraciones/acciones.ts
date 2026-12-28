"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { ajustarContadorDelMes } from "@/lib/apisperu/estado";
import { ErrorDeCampo, SOLO_LECTURA, type EstadoForm } from "@/lib/comun/formulario";
import { exigirSesion } from "@/lib/sesion";

export async function ajustarContador(_: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };
  const usadas = String(formData.get("usadas") ?? "");
  try {
    const { despues } = await ajustarContadorDelMes(db, usadas, new Date());
    revalidatePath("/ajustes/integraciones");
    return { ok: `Contador ajustado a ${despues.toLocaleString("en-US")}.` };
  } catch (error) {
    if (error instanceof ErrorDeCampo) return { errores: { [error.campo]: error.message }, valores: { usadas } };
    throw error;
  }
}
