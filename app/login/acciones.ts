"use server";

import { redirect } from "next/navigation";
import { autenticar } from "@/lib/acceso";
import { db } from "@/lib/db";
import { MENSAJE_CREDENCIALES, loginSchema, mensajeBloqueo } from "@/lib/login";
import { iniciarSesion } from "@/lib/sesion";

export type EstadoLogin = {
  error?: string;
  errores?: { ruc?: string; contrasena?: string };
  // Se devuelve el RUC para no obligar a escribirlo de nuevo; la contraseña nunca.
  ruc?: string;
};

export async function ingresar(
  _estado: EstadoLogin,
  formData: FormData,
): Promise<EstadoLogin> {
  const ruc = String(formData.get("ruc") ?? "");
  const datos = loginSchema.safeParse({
    ruc,
    contrasena: String(formData.get("contrasena") ?? ""),
    recordar: formData.get("recordar") === "on",
  });

  if (!datos.success) {
    const campos = datos.error.flatten().fieldErrors;
    return {
      ruc,
      errores: { ruc: campos.ruc?.[0], contrasena: campos.contrasena?.[0] },
    };
  }

  const ahora = new Date();
  const resultado = await autenticar(db, datos.data, ahora);

  if (!resultado.ok) {
    return {
      ruc,
      error:
        resultado.motivo === "bloqueado"
          ? mensajeBloqueo(resultado.hasta, ahora)
          : MENSAJE_CREDENCIALES,
    };
  }

  await iniciarSesion(resultado.usuarioId, datos.data.recordar);
  redirect("/");
}
