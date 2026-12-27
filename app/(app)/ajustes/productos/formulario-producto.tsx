"use client";

import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { AvisoForm } from "@/components/ui/aviso-form";
import { Boton } from "@/components/ui/boton";
import { AreaTexto, Campo } from "@/components/ui/campo";
import { ConfirmarCambios } from "@/components/ui/confirmar-cambios";
import type { Cambio } from "@/lib/cambios";
import type { EstadoForm } from "@/lib/ajustes/comun";
import { cambiosDeProducto } from "@/lib/ajustes/productos-cambios";
import { guardarProducto } from "./acciones";

export type DatosProductoForm = { id?: number; descripcion: string; unidad: string; precioBase: string };

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "");

export function FormularioProducto({
  producto,
  onGuardada,
  onSinCambios,
  onCancelar,
}: {
  producto: DatosProductoForm;
  onGuardada: (mensaje: string) => void;
  onSinCambios: () => void;
  onCancelar: () => void;
}) {
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(guardarProducto, {});
  const [porConfirmar, setPorConfirmar] = useState<{ cambios: Cambio[]; datos: FormData } | null>(null);
  const e = estado.errores ?? {};
  const v = { ...producto, ...estado.valores };
  const editando = producto.id !== undefined;

  useEffect(() => {
    if (estado.ok) onGuardada(estado.ok);
  }, [estado, onGuardada]);

  // Crear no pide confirmación. Editar muestra antes → después; si lo escrito no
  // es válido se envía igual para que el servidor explique el error.
  function alEnviar(evento: FormEvent<HTMLFormElement>) {
    if (!editando) return;
    const datos = new FormData(evento.currentTarget);
    const cambios = cambiosDeProducto(producto, {
      descripcion: texto(datos, "descripcion"),
      unidad: texto(datos, "unidad"),
      precioBase: texto(datos, "precioBase"),
    });
    if (cambios === null) return;
    evento.preventDefault();
    if (cambios.length === 0) onSinCambios();
    else setPorConfirmar({ cambios, datos });
  }

  return (
    <>
      <form action={accion} onSubmit={alEnviar} className="flex flex-col gap-4" noValidate>
        {editando ? <input type="hidden" name="id" value={producto.id} /> : null}
        <AvisoForm ok={estado.ok} error={estado.error} />
        <div className="grid gap-4 md:grid-cols-2">
          <AreaTexto
            etiqueta="Descripción"
            name="descripcion"
            rows={2}
            defaultValue={v.descripcion}
            error={e.descripcion}
            placeholder="Ej.: Cable eléctrico 2x12 AWG"
            className="md:col-span-2"
            required
          />
          <Campo etiqueta="Unidad" name="unidad" defaultValue={v.unidad} error={e.unidad} placeholder="Ej.: unidad, m, rollo" required />
          <Campo
            etiqueta="Precio base (S/)"
            name="precioBase"
            inputMode="decimal"
            defaultValue={v.precioBase}
            error={e.precioBase}
            ayuda="Sin IGV. Cada cotización puede cambiarlo."
            required
          />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Boton variante="secundario" onClick={onCancelar} disabled={pendiente}>
            Cancelar
          </Boton>
          <Boton type="submit" disabled={pendiente}>
            {pendiente ? "Guardando…" : "Guardar"}
          </Boton>
        </div>
      </form>

      <ConfirmarCambios
        abierto={porConfirmar !== null}
        cambios={porConfirmar?.cambios ?? []}
        pendiente={pendiente}
        onVolver={() => setPorConfirmar(null)}
        onConfirmar={() => {
          const datos = porConfirmar?.datos;
          setPorConfirmar(null);
          if (datos) startTransition(() => accion(datos));
        }}
      />
    </>
  );
}
