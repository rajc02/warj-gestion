"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { ErrorAjustes, ErrorDeCampo, erroresDeZod, type EstadoForm } from "@/lib/ajustes/comun";
import { cambiarContrasena, cambioContrasenaSchema } from "@/lib/ajustes/seguridad";
import { exigirSesion } from "@/lib/sesion";
import { NOMBRE_COOKIE } from "@/lib/sesion-cookie";

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "");

// Cualquier usuario, también el de solo lectura, puede cambiar su propia contraseña.
// Nunca se devuelven las contraseñas escritas, ni siquiera con un error.
export async function cambiarMiContrasena(_: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const usuario = await exigirSesion();

  const validado = cambioContrasenaSchema.safeParse({
    actual: texto(formData, "actual"),
    nueva: texto(formData, "nueva"),
    repetir: texto(formData, "repetir"),
  });
  if (!validado.success) return { errores: erroresDeZod(validado.error) };

  try {
    const token = (await cookies()).get(NOMBRE_COOKIE)?.value;
    const { sesionesCerradas } = await cambiarContrasena(db, usuario.id, validado.data, token);
    revalidatePath("/ajustes/seguridad");
    return {
      ok:
        sesionesCerradas === 0
          ? "Contraseña cambiada. No había otras sesiones abiertas."
          : `Contraseña cambiada. Se ${sesionesCerradas === 1 ? "cerró 1 sesión abierta" : `cerraron ${sesionesCerradas} sesiones abiertas`} en otros dispositivos.`,
    };
  } catch (error) {
    if (error instanceof ErrorDeCampo) return { errores: { [error.campo]: error.message } };
    if (error instanceof ErrorAjustes) return { error: error.message };
    throw error;
  }
}
