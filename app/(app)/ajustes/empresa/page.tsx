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
    <div className="flex flex-col gap-6">
      <Tarjeta>
        <h2 className="mb-1 text-lg font-bold">Datos de la empresa</h2>
        <p className="mb-5 text-sm text-texto-suave">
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

      <Tarjeta>
        <h2 className="mb-5 text-lg font-bold">Logo y firma</h2>
        <div className="grid gap-8 md:grid-cols-2">
          <PanelImagen
            tipo="logo"
            titulo="Logo"
            ayuda="PNG o JPG, máximo 1 MB. Sale en la parte superior del PDF."
            version={version("logo")}
            soloLectura={soloLectura}
          />
          <PanelImagen
            tipo="firma"
            titulo="Firma"
            ayuda="PNG o JPG, máximo 1 MB. Sale al final de la cotización."
            version={version("firma")}
            soloLectura={soloLectura}
          />
        </div>
      </Tarjeta>
    </div>
  );
}
