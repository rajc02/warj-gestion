"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { ErrorAjustes, SOLO_LECTURA, erroresDeZod, type EstadoForm } from "@/lib/ajustes/comun";
import { eliminarImagen, empresaSchema, guardarEmpresa, guardarImagen } from "@/lib/ajustes/empresa";
import { exigirSesion } from "@/lib/sesion";

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "");

export async function guardarDatosEmpresa(_: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };

  const datos = {
    ruc: texto(formData, "ruc"),
    razonSocial: texto(formData, "razonSocial"),
    direccion: texto(formData, "direccion"),
    telefono: texto(formData, "telefono"),
    cuentasTextoPdf: texto(formData, "cuentasTextoPdf"),
  };
  const validado = empresaSchema.safeParse(datos);
  if (!validado.success) return { errores: erroresDeZod(validado.error), valores: datos };

  await guardarEmpresa(db, validado.data);
  revalidatePath("/ajustes/empresa");
  return { ok: "Datos de la empresa guardados." };
}

// Con su género, para que los avisos suenen bien: "Firma actualizada".
const NOMBRE_IMAGEN = {
  logo: { actualizado: "Logo actualizado.", quitado: "Logo quitado." },
  firma: { actualizado: "Firma actualizada.", quitado: "Firma quitada." },
} as const;

function tipoImagen(formData: FormData): keyof typeof NOMBRE_IMAGEN | null {
  const tipo = texto(formData, "tipo");
  return tipo === "logo" || tipo === "firma" ? tipo : null;
}

export async function subirImagen(_: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };

  const tipo = tipoImagen(formData);
  const archivo = formData.get("archivo");
  if (!tipo || !(archivo instanceof File)) return { error: "Elige una imagen." };

  try {
    await guardarImagen(db, tipo, new Uint8Array(await archivo.arrayBuffer()));
  } catch (error) {
    if (error instanceof ErrorAjustes) return { error: error.message };
    throw error;
  }
  revalidatePath("/ajustes/empresa");
  return { ok: NOMBRE_IMAGEN[tipo].actualizado };
}

export async function quitarImagen(_: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };

  const tipo = tipoImagen(formData);
  if (!tipo) return { error: "No se pudo quitar la imagen." };

  await eliminarImagen(db, tipo);
  revalidatePath("/ajustes/empresa");
  return { ok: NOMBRE_IMAGEN[tipo].quitado };
}
