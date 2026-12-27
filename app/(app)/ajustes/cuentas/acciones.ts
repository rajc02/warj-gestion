"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { ErrorAjustes, SOLO_LECTURA, erroresDeZod, type EstadoForm } from "@/lib/ajustes/comun";
import { actualizarCuenta, cambiarEstadoCuenta, crearCuenta, cuentaSchema } from "@/lib/ajustes/cuentas";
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
  return { ok: id ? "Cuenta actualizada." : "Cuenta creada." };
}

export async function alternarCuenta(formData: FormData): Promise<void> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") throw new ErrorAjustes(SOLO_LECTURA);

  const id = Number(texto(formData, "id"));
  if (!Number.isInteger(id)) return;
  await cambiarEstadoCuenta(db, id, texto(formData, "activa") === "true");
  revalidatePath("/ajustes/cuentas");
}
