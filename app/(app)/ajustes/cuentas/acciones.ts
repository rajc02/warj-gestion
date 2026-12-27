"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { ErrorAjustes, SOLO_LECTURA, erroresDeZod, type EstadoForm } from "@/lib/ajustes/comun";
import {
  actualizarCuenta,
  cambiarEstadoCuenta,
  crearCuenta,
  cuentaSchema,
  eliminarCuenta,
} from "@/lib/ajustes/cuentas";
import { exigirSesion } from "@/lib/sesion";

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "");

export async function guardarCuenta(_: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };

  const crudo = {
    nombre: texto(formData, "nombre"),
    tipo: texto(formData, "tipo"),
    saldoInicial: texto(formData, "saldoInicial"),
    fechaSaldoInicial: texto(formData, "fechaSaldoInicial"),
  };
  const validado = cuentaSchema.safeParse(crudo);
  if (!validado.success) return { errores: erroresDeZod(validado.error), valores: crudo };

  const idTexto = texto(formData, "id");
  const id = idTexto ? Number(idTexto) : null;
  if (idTexto && !Number.isInteger(id)) return { error: "La cuenta no existe.", valores: crudo };

  try {
    if (id) await actualizarCuenta(db, id, validado.data);
    else await crearCuenta(db, validado.data);
  } catch (error) {
    if (error instanceof ErrorAjustes) return { errores: { nombre: error.message }, valores: crudo };
    throw error;
  }
  revalidatePath("/ajustes/cuentas");
  return { ok: id ? "Cuenta guardada." : "Cuenta creada." };
}

export async function cambiarEstado(id: number, activa: boolean): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };
  if (!Number.isInteger(id) || typeof activa !== "boolean") return { error: "La cuenta no existe." };

  try {
    await cambiarEstadoCuenta(db, id, activa);
  } catch (error) {
    if (error instanceof ErrorAjustes) return { error: error.message };
    throw error;
  }
  revalidatePath("/ajustes/cuentas");
  return { ok: activa ? "Cuenta reactivada." : "Cuenta desactivada." };
}

export async function eliminar(id: number): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };
  if (!Number.isInteger(id)) return { error: "La cuenta no existe." };

  try {
    await eliminarCuenta(db, id);
  } catch (error) {
    if (error instanceof ErrorAjustes) return { error: error.message };
    throw error;
  }
  revalidatePath("/ajustes/cuentas");
  return { ok: "Cuenta eliminada." };
}
