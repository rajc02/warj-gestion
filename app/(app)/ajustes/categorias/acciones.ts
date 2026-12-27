"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { ErrorAjustes, SOLO_LECTURA, erroresDeZod, type EstadoForm } from "@/lib/ajustes/comun";
import {
  actualizarCategoria,
  cambiarEstadoCategoria,
  categoriaSchema,
  crearCategoria,
  eliminarCategoria,
} from "@/lib/ajustes/categorias";
import { exigirSesion } from "@/lib/sesion";

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "");

// Los errores de regla (nombre repetido, tipo bloqueado) se muestran bajo el campo
// que corresponde.
const CAMPO_DEL_ERROR: Record<string, string> = { "no puedes cambiar su tipo": "tipo" };

export async function guardarCategoria(_: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };

  const crudo = { nombre: texto(formData, "nombre"), tipo: texto(formData, "tipo") };
  const validado = categoriaSchema.safeParse(crudo);
  if (!validado.success) return { errores: erroresDeZod(validado.error), valores: crudo };

  const idTexto = texto(formData, "id");
  const id = idTexto ? Number(idTexto) : null;
  if (idTexto && !Number.isInteger(id)) return { error: "La categoría no existe.", valores: crudo };

  try {
    if (id) await actualizarCategoria(db, id, validado.data);
    else await crearCategoria(db, validado.data);
  } catch (error) {
    if (error instanceof ErrorAjustes) {
      const campo = Object.entries(CAMPO_DEL_ERROR).find(([frase]) => error.message.includes(frase))?.[1] ?? "nombre";
      return { errores: { [campo]: error.message }, valores: crudo };
    }
    throw error;
  }
  revalidatePath("/ajustes/categorias");
  return { ok: id ? "Categoría guardada." : "Categoría creada." };
}

async function conAdmin(id: number, ejecutar: () => Promise<string>): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };
  if (!Number.isInteger(id)) return { error: "La categoría no existe." };
  try {
    const ok = await ejecutar();
    revalidatePath("/ajustes/categorias");
    return { ok };
  } catch (error) {
    if (error instanceof ErrorAjustes) return { error: error.message };
    throw error;
  }
}

export async function cambiarEstado(id: number, activa: boolean): Promise<EstadoForm> {
  if (typeof activa !== "boolean") return { error: "La categoría no existe." };
  return conAdmin(id, async () => {
    await cambiarEstadoCategoria(db, id, activa);
    return activa ? "Categoría reactivada." : "Categoría desactivada.";
  });
}

export async function eliminar(id: number): Promise<EstadoForm> {
  return conAdmin(id, async () => {
    await eliminarCategoria(db, id);
    return "Categoría eliminada.";
  });
}
