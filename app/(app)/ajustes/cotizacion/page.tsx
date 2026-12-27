import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { Tarjeta } from "@/components/ui/tarjeta";
import { db } from "@/lib/db";
import { mayorNumeroDelAnio, obtenerAjustesCotizacion } from "@/lib/ajustes/cotizacion";
import { hoyEnLima } from "@/lib/instalacion";
import { numeroInicialVigente } from "@/lib/numeracion";
import { exigirSesion } from "@/lib/sesion";
import { FormularioNumeracion, FormularioValores } from "./formularios-cotizacion";

export const metadata: Metadata = { title: "Cotización · Ajustes" };

export default function Cotizacion() {
  return (
    <Suspense fallback={<Tarjeta className="h-64" />}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  const usuario = await exigirSesion();
  const soloLectura = usuario.rol !== "admin";
  await io();
  const anio = hoyEnLima(new Date()).getUTCFullYear();
  const [ajustes, mayorDelAnio] = await Promise.all([obtenerAjustesCotizacion(db), mayorNumeroDelAnio(db, anio)]);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-5">
      <Tarjeta className="lg:col-span-2">
        <h2 className="text-lg font-bold">Numeración {anio}</h2>
        <p className="mt-0.5 mb-4 text-sm text-texto-suave">Las cotizaciones se numeran por año: 001-{anio}.</p>
        <FormularioNumeracion
          numeroInicial={numeroInicialVigente(ajustes.numeroInicial, ajustes.anioInicial, anio)}
          anio={anio}
          mayorDelAnio={mayorDelAnio}
          soloLectura={soloLectura}
        />
      </Tarjeta>

      <Tarjeta className="lg:col-span-3">
        <h2 className="text-lg font-bold">Valores por defecto</h2>
        <p className="mt-0.5 mb-4 text-sm text-texto-suave">
          Son el punto de partida de cada cotización nueva. En cada cotización los puedes cambiar sin tocar estos
          ajustes.
        </p>
        <FormularioValores
          soloLectura={soloLectura}
          valores={{
            entrega: ajustes.entrega,
            formaPago: ajustes.formaPago,
            validezDias: ajustes.validezDias === null ? "" : String(ajustes.validezDias),
            observaciones: ajustes.observaciones,
          }}
        />
      </Tarjeta>
    </div>
  );
}
