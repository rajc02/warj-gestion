"use client";

import { useActionState } from "react";
import { AvisoForm } from "@/components/ui/aviso-form";
import { Boton } from "@/components/ui/boton";
import { AreaTexto, Campo } from "@/components/ui/campo";
import type { EstadoForm } from "@/lib/ajustes/comun";
import { guardarDatosEmpresa } from "./acciones";

type Datos = {
  ruc: string;
  razonSocial: string;
  direccion: string;
  telefono: string;
  cuentasTextoPdf: string;
};

export function FormularioEmpresa({ datos, soloLectura }: { datos: Datos; soloLectura: boolean }) {
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(guardarDatosEmpresa, {});
  const e = estado.errores ?? {};
  const v: Datos = { ...datos, ...estado.valores };
  const bloqueado = { disabled: soloLectura };

  return (
    <form action={accion} className="flex flex-col gap-4" noValidate>
      <AvisoForm ok={estado.ok} error={estado.error} />
      <div className="grid gap-4 md:grid-cols-2">
        <Campo etiqueta="Razón social" name="razonSocial" defaultValue={v.razonSocial} error={e.razonSocial} required {...bloqueado} />
        <Campo etiqueta="RUC" name="ruc" inputMode="numeric" defaultValue={v.ruc} error={e.ruc} required {...bloqueado} />
        <Campo etiqueta="Dirección" name="direccion" defaultValue={v.direccion} error={e.direccion} className="md:col-span-2" {...bloqueado} />
        <Campo etiqueta="Teléfonos" name="telefono" defaultValue={v.telefono} error={e.telefono} ayuda="Salen en el encabezado del PDF." className="md:col-span-2" {...bloqueado} />
        <AreaTexto
          etiqueta="Cuentas bancarias del PDF"
          name="cuentasTextoPdf"
          defaultValue={v.cuentasTextoPdf}
          error={e.cuentasTextoPdf}
          ayuda="Escribe cada cuenta en su línea. Sale tal cual al pie de la cotización."
          className="md:col-span-2"
          {...bloqueado}
        />
      </div>
      {soloLectura ? null : (
        <div>
          <Boton type="submit" disabled={pendiente}>
            {pendiente ? "Guardando…" : "Guardar cambios"}
          </Boton>
        </div>
      )}
    </form>
  );
}
