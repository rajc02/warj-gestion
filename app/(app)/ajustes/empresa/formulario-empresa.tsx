"use client";

import { useActionState, useEffect } from "react";
import { useAviso } from "@/components/ui/aviso";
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
  const avisar = useAviso();
  const e = estado.errores ?? {};

  useEffect(() => {
    if (estado.ok) avisar(estado.ok);
    if (estado.error) avisar(estado.error, "error");
  }, [estado, avisar]);
  const v: Datos = { ...datos, ...estado.valores };
  const bloqueado = { disabled: soloLectura };

  return (
    <form action={accion} className="flex flex-col gap-3.5" noValidate>
      <div className="grid gap-4 md:grid-cols-2">
        <Campo etiqueta="Razón social" name="razonSocial" defaultValue={v.razonSocial} error={e.razonSocial} required {...bloqueado} />
        <Campo etiqueta="RUC" name="ruc" inputMode="numeric" defaultValue={v.ruc} error={e.ruc} required {...bloqueado} />
        <Campo etiqueta="Dirección" name="direccion" defaultValue={v.direccion} error={e.direccion} {...bloqueado} />
        <Campo etiqueta="Teléfonos" name="telefono" defaultValue={v.telefono} error={e.telefono} {...bloqueado} />
        <AreaTexto
          etiqueta="Cuentas bancarias del PDF"
          name="cuentasTextoPdf"
          defaultValue={v.cuentasTextoPdf}
          error={e.cuentasTextoPdf}
          rows={3}
          ayuda="Una cuenta por línea. Sale tal cual al pie de la cotización."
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
