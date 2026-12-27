"use client";

import type { Cambio } from "@/lib/cambios";
import { Boton } from "./boton";
import { Modal } from "./modal";

// Se muestra al guardar una edición: lista lo que cambió (antes → después) para
// confirmar sin tener que recordar qué se tocó.
export function ConfirmarCambios({
  abierto,
  cambios,
  pendiente = false,
  onConfirmar,
  onVolver,
}: {
  abierto: boolean;
  cambios: readonly Cambio[];
  pendiente?: boolean;
  onConfirmar: () => void;
  onVolver: () => void;
}) {
  return (
    <Modal abierto={abierto} titulo="¿Guardar estos cambios?" onCerrar={onVolver} ancho="sm">
      <div className="flex flex-col gap-5">
        <dl className="flex flex-col gap-3">
          {cambios.map((c) => (
            <div key={c.campo} className="rounded-xl bg-fondo px-3.5 py-3 text-sm">
              <dt className="mb-1 text-[13px] font-semibold text-texto-suave">{c.campo}</dt>
              <dd className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-texto-suave line-through">{c.antes || "(vacío)"}</span>
                <span aria-label="cambia a">→</span>
                <span className="font-semibold">{c.despues || "(vacío)"}</span>
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex justify-end gap-2.5">
          <Boton variante="secundario" onClick={onVolver} disabled={pendiente}>
            Seguir editando
          </Boton>
          <Boton onClick={onConfirmar} disabled={pendiente}>
            {pendiente ? "Guardando…" : "Confirmar y guardar"}
          </Boton>
        </div>
      </div>
    </Modal>
  );
}
