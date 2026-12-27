import { Suspense } from "react";
import { salir } from "@/app/acciones-sesion";
import { Boton } from "@/components/ui/boton";
import { Tarjeta } from "@/components/ui/tarjeta";
import { exigirSesion } from "@/lib/sesion";
import { nombrePropio } from "@/lib/texto";

// Página provisional: el paso 8 la reemplaza con el menú lateral y el Inicio.
// La sesión se lee dentro de un <Suspense> junto al dato, no en un layout:
// así la estructura aparece al instante y el resto llega por streaming.
export default function Inicio() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <Tarjeta className="w-full max-w-md">
        <Suspense fallback={<p className="text-texto-suave">Cargando…</p>}>
          <Saludo />
        </Suspense>
      </Tarjeta>
    </main>
  );
}

async function Saludo() {
  const usuario = await exigirSesion();
  return (
    <>
      <h1 className="text-2xl font-bold">Hola, {nombrePropio(usuario.nombre)}</h1>
      <p className="mt-1 text-texto-suave">Entraste con el RUC {usuario.rucLogin}.</p>
      <form action={salir} className="mt-6">
        <Boton type="submit" variante="secundario">
          Cerrar sesión
        </Boton>
      </form>
    </>
  );
}
