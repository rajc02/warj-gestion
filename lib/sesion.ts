import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import {
  buscarSesionValida,
  cerrarSesionPorToken,
  crearSesion,
  type UsuarioSesion,
} from "@/lib/sesion-db";

const esProduccion = process.env.NODE_ENV === "production";

// El prefijo __Host- obliga al navegador a aceptar la cookie solo por HTTPS,
// sin dominio y en toda la ruta. En local (http) no se puede usar.
export const NOMBRE_COOKIE = esProduccion ? "__Host-warj_sesion" : "warj_sesion";

export async function iniciarSesion(
  usuarioId: number,
  recordar: boolean,
): Promise<void> {
  const { token, expiraEn } = await crearSesion(db, usuarioId, recordar);
  (await cookies()).set(NOMBRE_COOKIE, token, {
    httpOnly: true,
    secure: esProduccion,
    sameSite: "lax",
    path: "/",
    // Sin "recordar" la cookie muere al cerrar el navegador, y además
    // la sesión vence en el servidor a las 24 horas.
    ...(recordar ? { expires: expiraEn } : {}),
  });
}

// Se lee una sola vez por petición aunque varias partes la pidan.
export const obtenerSesion = cache(async (): Promise<UsuarioSesion | null> => {
  const token = (await cookies()).get(NOMBRE_COOKIE)?.value;
  if (!token) return null;
  return buscarSesionValida(db, token);
});

// Para páginas y acciones del servidor: sin sesión válida, va al login.
export async function exigirSesion(): Promise<UsuarioSesion> {
  const sesion = await obtenerSesion();
  if (!sesion) redirect("/login");
  return sesion;
}

export async function cerrarSesion(): Promise<void> {
  const almacen = await cookies();
  const token = almacen.get(NOMBRE_COOKIE)?.value;
  if (token) await cerrarSesionPorToken(db, token);
  almacen.delete(NOMBRE_COOKIE);
}
