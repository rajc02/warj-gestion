import type { Metadata } from "next";
import { Suspense } from "react";
import { Tarjeta } from "@/components/ui/tarjeta";
import { db } from "@/lib/db";
import { obtenerUltimoAcceso } from "@/lib/ajustes/seguridad";
import { formatearFechaHora } from "@/lib/fechas";
import { exigirSesion } from "@/lib/sesion";
import { FormularioContrasena } from "./formulario-contrasena";

export const metadata: Metadata = { title: "Seguridad · Ajustes" };

export default function Pagina() {
  return (
    <Suspense fallback={<Tarjeta className="h-64" />}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  const usuario = await exigirSesion();
  const ultimoAcceso = await obtenerUltimoAcceso(db, usuario.id);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-3">
      <Tarjeta className="lg:col-span-2">
        <h2 className="text-lg font-bold">Cambiar contraseña</h2>
        <p className="mt-0.5 mb-4 text-sm text-texto-suave">
          Al cambiarla se cierran tus sesiones en otros dispositivos.
        </p>
        <FormularioContrasena />
      </Tarjeta>

      <Tarjeta>
        <h2 className="mb-3 text-lg font-bold">Tu cuenta</h2>
        <dl className="flex flex-col gap-3.5 text-sm">
          <div>
            <dt className="mb-0.5 text-[13px] font-semibold text-texto-suave">Usuario</dt>
            <dd>{usuario.nombre}</dd>
          </div>
          <div>
            <dt className="mb-0.5 text-[13px] font-semibold text-texto-suave">RUC de acceso</dt>
            <dd>{usuario.rucLogin}</dd>
          </div>
          <div>
            <dt className="mb-0.5 text-[13px] font-semibold text-texto-suave">Último acceso</dt>
            <dd>{ultimoAcceso ? formatearFechaHora(ultimoAcceso) : "Sin registro"}</dd>
          </div>
        </dl>
      </Tarjeta>
    </div>
  );
}
