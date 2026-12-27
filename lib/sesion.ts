import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { COOKIE_SEGURA, NOMBRE_COOKIE } from "@/lib/sesion-cookie";
import {
  buscarSesionValida,
  cerrarSesionPorToken,
  crearSesion,
  type UsuarioSesion,
} from "@/lib/sesion-db";

export async function iniciarSesion(
  usuarioId: number,
  recordar: boolean,
): Promise<void> {
  const { token, expiraEn } = await crearSesion(db, usuarioId, recordar);
  (await cookies()).set(NOMBRE_COOKIE, token, {
    httpOnly: true,
    secure: COOKIE_SEGURA,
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
  // La vigencia de la sesión depende de la hora actual: con Cache Components
  // eso solo puede resolverse al atender la petición, nunca al prerenderizar.
  await io();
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
