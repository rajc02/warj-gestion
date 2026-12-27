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
      <input type="hidden" name={name} value={valor} />
      <Popover.Root open={abierto} onOpenChange={setAbierto}>
        {/* El ancla es la etiqueta más el campo: si el calendario tiene que
            voltearse hacia arriba, queda por encima de la etiqueta y no la tapa. */}
        <Popover.Anchor>
          <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
            {etiqueta}
          </label>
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
        </Popover.Anchor>
        <Popover.Portal>
          <Popover.Content
            side="bottom"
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
            className="calendario z-[60] max-h-(--radix-popover-content-available-height) overflow-y-auto rounded-2xl border border-borde bg-tarjeta p-3 shadow-lg outline-none"
          >
            <Calendario valor={valor} hoy={hoy} onElegir={elegir} />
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

// Vive aparte para que el mes visible vuelva al elegido cada vez que se abre.
// "Hoy" y las flechas comparten una sola fila arriba: el calendario queda bajo
// (unos 310 px) y cabe debajo del campo aun en pantallas de poca altura.
function Calendario({ valor, hoy, onElegir }: { valor: string; hoy: string; onElegir: (iso: string) => void }) {
  const [mes, setMes] = useState(aLocal(valor || hoy));
  const mover = (delta: number) => setMes((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="pl-1 text-[15px] font-bold" aria-live="polite">
          {etiquetaMes(aIso(mes).slice(0, 7))}
        </span>
        <div className="flex items-center gap-1">
          <Boton variante="secundario" className="mr-1 h-8 px-3 text-[13px]" onClick={() => onElegir(hoy)}>
            Hoy
          </Boton>
          <button
            type="button"
            aria-label="Mes anterior"
            onClick={() => mover(-1)}
            className="flex size-8 items-center justify-center rounded-lg text-primario hover:bg-primario-suave focus-visible:outline-2 focus-visible:outline-primario"
          >
            <Icono nombre="izquierda" tamano={18} />
          </button>
          <button
            type="button"
            aria-label="Mes siguiente"
            onClick={() => mover(1)}
            className="flex size-8 items-center justify-center rounded-lg text-primario hover:bg-primario-suave focus-visible:outline-2 focus-visible:outline-primario"
          >
            <Icono nombre="derecha" tamano={18} />
          </button>
        </div>
      </div>
      <DayPicker
        mode="single"
        locale={es}
        weekStartsOn={1}
        required
        hideNavigation
        month={mes}
        onMonthChange={setMes}
        selected={valor ? aLocal(valor) : undefined}
        today={aLocal(hoy)}
        onSelect={(f) => onElegir(aIso(f))}
        // El mes ya se muestra arriba; aquí solo queda para lectores de pantalla.
        classNames={{ month_caption: "sr-only" }}
        formatters={{ formatCaption: (f) => etiquetaMes(aIso(f).slice(0, 7)) }}
      />
    </div>
  );
}
