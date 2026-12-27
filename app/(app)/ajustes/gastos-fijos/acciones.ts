"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { ErrorAjustes, ErrorDeCampo, SOLO_LECTURA, erroresDeZod, type EstadoForm } from "@/lib/ajustes/comun";
import {
  actualizarGastoFijo,
  cambiarEstadoGastoFijo,
  crearGastoFijo,
  eliminarGastoFijo,
  gastoFijoSchema,
} from "@/lib/ajustes/gastos-fijos";
import { exigirSesion } from "@/lib/sesion";

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "");

export async function guardarGastoFijo(_: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };

  const crudo = {
    detalle: texto(formData, "detalle"),
    categoriaId: texto(formData, "categoriaId"),
    monto: texto(formData, "monto"),
    dia: texto(formData, "dia"),
    cuentaId: texto(formData, "cuentaId"),
    conIgv: texto(formData, "conIgv") === "true" ? "true" : "false",
  };
  const validado = gastoFijoSchema.safeParse({ ...crudo, conIgv: crudo.conIgv === "true" });
  if (!validado.success) return { errores: erroresDeZod(validado.error), valores: crudo };

  const idTexto = texto(formData, "id");
  const id = idTexto ? Number(idTexto) : null;
  if (idTexto && !Number.isInteger(id)) return { error: "El gasto fijo no existe.", valores: crudo };

  try {
    if (id) await actualizarGastoFijo(db, id, validado.data);
    else await crearGastoFijo(db, validado.data);
  } catch (error) {
    if (error instanceof ErrorDeCampo) return { errores: { [error.campo]: error.message }, valores: crudo };
    if (error instanceof ErrorAjustes) return { error: error.message, valores: crudo };
    throw error;
  }
  revalidatePath("/ajustes/gastos-fijos");
  return { ok: id ? "Gasto fijo guardado." : "Gasto fijo creado." };
}

async function conAdmin(id: number, ejecutar: () => Promise<string>): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };
  if (!Number.isInteger(id)) return { error: "El gasto fijo no existe." };
  try {
    const ok = await ejecutar();
    revalidatePath("/ajustes/gastos-fijos");
    return { ok };
  } catch (error) {
    if (error instanceof ErrorAjustes) return { error: error.message };
    throw error;
  }
}

export async function cambiarEstado(id: number, activo: boolean): Promise<EstadoForm> {
  if (typeof activo !== "boolean") return { error: "El gasto fijo no existe." };
  return conAdmin(id, async () => {
    await cambiarEstadoGastoFijo(db, id, activo);
    return activo ? "Gasto fijo reactivado." : "Gasto fijo desactivado.";
  });
}

export async function eliminar(id: number): Promise<EstadoForm> {
  return conAdmin(id, async () => {
    await eliminarGastoFijo(db, id);
    return "Gasto fijo eliminado.";
  });
}
