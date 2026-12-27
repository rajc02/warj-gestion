"use client";

import * as Switch from "@radix-ui/react-switch";
import { useId, useRef } from "react";

// Interruptor para opciones de activar o desactivar, en vez de una casilla.
export function Interruptor({
  etiqueta,
  activado,
  onCambio,
}: {
  etiqueta: string;
  activado: boolean;
  onCambio: (activado: boolean) => void;
}) {
  const id = useId();
  // Radix escucha el "reset" del formulario y vuelve el interruptor a su valor
  // inicial. React reinicia el formulario después de cada envío, así que un error
  // de validación apagaba el interruptor. Solo se aceptan cambios hechos con un
  // clic o con el teclado.
  const porUsuario = useRef(false);
  return (
    <div className="flex items-center gap-2.5">
      <Switch.Root
        id={id}
        checked={activado}
        onClickCapture={() => {
          porUsuario.current = true;
        }}
        onCheckedChange={(nuevo) => {
          if (!porUsuario.current) return;
          porUsuario.current = false;
          onCambio(nuevo);
        }}
        className="relative h-6 w-11 shrink-0 cursor-pointer rounded-full bg-[#c9ced6] transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primario data-[state=checked]:bg-primario"
      >
        <Switch.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px]" />
      </Switch.Root>
      <label htmlFor={id} className="cursor-pointer text-sm text-texto-suave select-none">
        {etiqueta}
      </label>
    </div>
  );
}
