import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Tarjeta } from "@/components/ui/tarjeta";
import { obtenerSesion } from "@/lib/sesion";
import { FormularioLogin } from "./formulario";

export const metadata: Metadata = { title: "Ingresar · WARJ Gestión" };

// Quien ya tiene sesión no necesita ver el login. Va en su propio
// <Suspense> porque leer la cookie no puede entrar en la parte estática.
async function RedirigirSiHaySesion() {
  if (await obtenerSesion()) redirect("/");
  return null;
}

export default function PaginaLogin() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-3">
          <div
            aria-hidden="true"
            className="flex size-10 items-center justify-center rounded-xl bg-acento text-lg font-extrabold"
          >
            W
          </div>
          <div>
            <h1 className="text-lg leading-tight font-extrabold tracking-tight">
              WARJ Gestión
            </h1>
            <p className="text-xs text-texto-suave">Distribuidores S.A.C.</p>
          </div>
        </div>
        <Tarjeta className="p-7">
          <h2 className="mb-5 text-xl font-bold">Ingresa a tu cuenta</h2>
          <FormularioLogin />
        </Tarjeta>
      </div>
      <Suspense>
        <RedirigirSiHaySesion />
      </Suspense>
    </main>
  );
}
