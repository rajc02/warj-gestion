"use client";

import * as Popover from "@radix-ui/react-popover";
import { useId, useState } from "react";
import { DayPicker } from "react-day-picker";
import { es } from "react-day-picker/locale";
import "react-day-picker/style.css";
import { formatearFecha, leerFechaIso } from "@/lib/fechas";
import { etiquetaMes } from "@/lib/mes";
import { Boton } from "./boton";
import { Icono } from "./iconos";

// El calendario trabaja con fechas locales; en la base la fecha es solo un día.
// Por eso se convierte de y a "aaaa-mm-dd" sin pasar por zonas horarias.
const aLocal = (iso: string) => {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a, m - 1, d);
};
const aIso = (f: Date) =>
  `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;

export function SelectorFecha({
  etiqueta,
  name,
  defaultValue = "",
  hoy,
  error,
  ayuda,
  className = "",
}: {
  etiqueta: string;
  name: string;
  defaultValue?: string;
  // Hoy en Lima, "aaaa-mm-dd". Lo da el servidor para no depender del reloj del navegador.
  hoy: string;
  error?: string;
  ayuda?: string;
  className?: string;
}) {
  const id = useId();
  const idMensaje = `${id}-mensaje`;
  const [valor, setValor] = useState(defaultValue);
  const [abierto, setAbierto] = useState(false);
  const fecha = valor ? leerFechaIso(valor) : null;
  const elegir = (iso: string) => {
    setValor(iso);
    setAbierto(false);
  };

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {etiqueta}
      </label>
      <input type="hidden" name={name} value={valor} />
      <Popover.Root open={abierto} onOpenChange={setAbierto}>
        <Popover.Trigger
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || ayuda ? idMensaje : undefined}
          className={`flex h-11 w-full items-center justify-between gap-2 rounded-xl border bg-tarjeta px-3.5 text-left text-sm outline-none focus:border-primario focus:ring-2 focus:ring-primario-suave ${
            error ? "border-error" : "border-borde"
          }`}
        >
          <span className={fecha ? "" : "text-texto-suave"}>{fecha ? formatearFecha(fecha) : "Elige una fecha"}</span>
          <span className="text-texto-suave">
            <Icono nombre="calendario" tamano={18} />
          </span>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={6}
            collisionPadding={12}
            // El foco va al día elegido para moverse con las flechas sin tabular.
            onOpenAutoFocus={(evento) => {
              evento.preventDefault();
              (evento.currentTarget as HTMLElement)
                .querySelector<HTMLButtonElement>('.rdp-day_button[tabindex="0"]')
                ?.focus();
            }}
            className="calendario z-[60] rounded-2xl border border-borde bg-tarjeta p-3 shadow-lg outline-none"
          >
            <DayPicker
              mode="single"
              locale={es}
              weekStartsOn={1}
              required
              selected={valor ? aLocal(valor) : undefined}
              defaultMonth={valor ? aLocal(valor) : aLocal(hoy)}
              today={aLocal(hoy)}
              onSelect={(f) => elegir(aIso(f))}
              formatters={{ formatCaption: (f) => etiquetaMes(aIso(f).slice(0, 7)) }}
            />
            <div className="mt-2 flex justify-end border-t border-borde pt-3">
              <Boton variante="secundario" className="h-9 px-4" onClick={() => elegir(hoy)}>
                Hoy
              </Boton>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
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
