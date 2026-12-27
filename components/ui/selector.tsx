"use client";

import * as Select from "@radix-ui/react-select";
import { useId } from "react";
import { Icono } from "./iconos";

export type OpcionSelector = { valor: string; etiqueta: string };

// Reemplaza al <select> nativo para que la lista tenga el estilo del diseño.
// Con `name` se envía en el formulario como cualquier otro campo.
export function Selector({
  etiqueta,
  name,
  opciones,
  defaultValue,
  placeholder = "Elige una opción",
  error,
  ayuda,
  className = "",
}: {
  etiqueta: string;
  name: string;
  opciones: readonly OpcionSelector[];
  defaultValue?: string;
  placeholder?: string;
  error?: string;
  ayuda?: string;
  className?: string;
}) {
  const id = useId();
  const idMensaje = `${id}-mensaje`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {etiqueta}
      </label>
      <Select.Root name={name} defaultValue={defaultValue || undefined}>
        <Select.Trigger
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || ayuda ? idMensaje : undefined}
          className={`flex h-11 w-full items-center justify-between gap-2 rounded-xl border bg-tarjeta px-3.5 text-left text-sm outline-none focus:border-primario focus:ring-2 focus:ring-primario-suave data-[placeholder]:text-texto-suave ${
            error ? "border-error" : "border-borde"
          }`}
        >
          <Select.Value placeholder={placeholder} />
          <Select.Icon className="text-texto-suave">
            <Icono nombre="abajo" tamano={18} />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            position="popper"
            side="bottom"
            sideOffset={6}
            collisionPadding={12}
            // Si de verdad no cabe abajo y se voltea, sube un poco más para no
            // tapar la etiqueta del campo (28 px = su alto con el margen).
            className="z-[60] max-h-(--radix-select-content-available-height) w-(--radix-select-trigger-width) overflow-y-auto rounded-xl border border-borde bg-tarjeta p-1 shadow-lg data-[side=top]:-translate-y-7"
          >
            <Select.Viewport>
              {opciones.map((o) => (
                <Select.Item
                  key={o.valor}
                  value={o.valor}
                  className="flex h-10 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 text-sm outline-none select-none data-[highlighted]:bg-primario-suave data-[state=checked]:font-semibold"
                >
                  <Select.ItemText>{o.etiqueta}</Select.ItemText>
                  <Select.ItemIndicator className="text-primario">
                    <Icono nombre="check" tamano={18} />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
      {error ? (
        <p id={idMensaje} className="mt-1.5 text-[13px] font-medium text-error">
          {error}
        </p>
      ) : ayuda ? (
        <p id={idMensaje} className="mt-1.5 text-[13px] text-texto-suave">
          {ayuda}
        </p>
      ) : null}
    </div>
  );
}
