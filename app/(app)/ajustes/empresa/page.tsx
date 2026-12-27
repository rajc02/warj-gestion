import type { Metadata } from "next";
import { Suspense } from "react";
import { Tarjeta } from "@/components/ui/tarjeta";
import { db } from "@/lib/db";
import { estadoImagenes, obtenerEmpresa } from "@/lib/ajustes/empresa";
import { exigirSesion } from "@/lib/sesion";
import { FormularioEmpresa } from "./formulario-empresa";
import { PanelImagen } from "./panel-imagen";

export const metadata: Metadata = { title: "Empresa · Ajustes" };

export default function Empresa() {
  return (
    <Suspense fallback={<Tarjeta className="h-64" />}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  const usuario = await exigirSesion();
  const soloLectura = usuario.rol !== "admin";
  const [empresa, imagenes] = await Promise.all([obtenerEmpresa(db), estadoImagenes(db)]);
  const version = (tipo: "logo" | "firma") =>
    imagenes.find((i) => i.tipo === tipo)?.actualizadoEn.getTime() ?? null;

  return (
    // Escritorio: datos a la izquierda (2/3) y logo y firma a la derecha (1/3),
    // para verlo todo sin desplazarte. Celular: una tarjeta debajo de la otra.
    <div className="grid items-start gap-6 lg:grid-cols-3">
      <Tarjeta className="lg:col-span-2">
        <h2 className="text-lg font-bold">Datos de la empresa</h2>
        <p className="mt-0.5 mb-4 text-sm text-texto-suave">
          Salen en el encabezado y el pie de tus cotizaciones en PDF.
        </p>
        <FormularioEmpresa
          soloLectura={soloLectura}
          datos={{
            ruc: empresa?.ruc ?? "",
            razonSocial: empresa?.razonSocial ?? "",
            direccion: empresa?.direccion ?? "",
            telefono: empresa?.telefono ?? "",
            cuentasTextoPdf: empresa?.cuentasTextoPdf ?? "",
          }}
        />
      </Tarjeta>

      <Tarjeta className="flex flex-col gap-5">
        <h2 className="text-lg font-bold">Logo y firma</h2>
        <PanelImagen
          tipo="logo"
          titulo="Logo"
          ayuda="PNG o JPG, máximo 1 MB. Va arriba del PDF."
          version={version("logo")}
          soloLectura={soloLectura}
        />
        <PanelImagen
          tipo="firma"
          titulo="Firma"
          ayuda="PNG o JPG, máximo 1 MB. Va al final del PDF."
          version={version("firma")}
          soloLectura={soloLectura}
        />
      </Tarjeta>
    </div>
  );
}
