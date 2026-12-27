"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { ErrorAjustes, SOLO_LECTURA, erroresDeZod, type EstadoForm } from "@/lib/ajustes/comun";
import {
  actualizarProducto,
  cambiarEstadoProducto,
  crearProducto,
  eliminarProducto,
  productoSchema,
} from "@/lib/ajustes/productos";
import { exigirSesion } from "@/lib/sesion";

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "");

export async function guardarProducto(_: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };

  const crudo = {
    descripcion: texto(formData, "descripcion"),
    unidad: texto(formData, "unidad"),
    precioBase: texto(formData, "precioBase"),
  };
  const validado = productoSchema.safeParse(crudo);
  if (!validado.success) return { errores: erroresDeZod(validado.error), valores: crudo };

  const idTexto = texto(formData, "id");
  const id = idTexto ? Number(idTexto) : null;
  if (idTexto && !Number.isInteger(id)) return { error: "El producto no existe.", valores: crudo };

  try {
    if (id) await actualizarProducto(db, id, validado.data);
    else await crearProducto(db, validado.data);
  } catch (error) {
    if (error instanceof ErrorAjustes) return { errores: { descripcion: error.message }, valores: crudo };
    throw error;
  }
  revalidatePath("/ajustes/productos");
  return { ok: id ? "Producto guardado." : "Producto creado." };
}

async function conAdmin(id: number, ejecutar: () => Promise<string>): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };
  if (!Number.isInteger(id)) return { error: "El producto no existe." };
  try {
    const ok = await ejecutar();
    revalidatePath("/ajustes/productos");
    return { ok };
  } catch (error) {
    if (error instanceof ErrorAjustes) return { error: error.message };
    throw error;
  }
}

export async function cambiarEstado(id: number, activo: boolean): Promise<EstadoForm> {
  if (typeof activo !== "boolean") return { error: "El producto no existe." };
  return conAdmin(id, async () => {
    await cambiarEstadoProducto(db, id, activo);
    return activo ? "Producto reactivado." : "Producto desactivado.";
  });
}

export async function eliminar(id: number): Promise<EstadoForm> {
  return conAdmin(id, async () => {
    await eliminarProducto(db, id);
    return "Producto eliminado.";
  });
}
