"use client";

import type { ReactNode } from "react";
import { Boton } from "./boton";
import { Modal } from "./modal";

// Confirmación antes de una acción que quita algo de uso. Explica qué pasa y qué
// se conserva, para que quien confirma no tenga que adivinarlo.
export function ConfirmarAccion({
  abierto,
  titulo,
  children,
  textoConfirmar,
  tono = "peligro",
  pendiente = false,
  error,
  onConfirmar,
  onCancelar,
}: {
  abierto: boolean;
  titulo: string;
  children: ReactNode;
  textoConfirmar: string;
  // "peligro" (rojo) quita algo de uso; "primario" lo devuelve.
  tono?: "peligro" | "primario";
  pendiente?: boolean;
  error?: string;
  onConfirmar: () => void;
  onCancelar: () => void;
}) {
  return (
    <Modal abierto={abierto} titulo={titulo} onCerrar={onCancelar} ancho="sm">
      <div className="flex flex-col gap-5">
        <div className="text-sm leading-relaxed text-texto-suave">{children}</div>
        {error ? (
          <p role="alert" className="rounded-xl bg-error-fondo px-3.5 py-3 text-sm font-medium text-error">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2.5">
          <Boton variante="secundario" onClick={onCancelar} disabled={pendiente}>
            Cancelar
          </Boton>
          <Boton variante={tono} onClick={onConfirmar} disabled={pendiente}>
            {pendiente ? "Un momento…" : textoConfirmar}
          </Boton>
        </div>
      </div>
    </Modal>
  );
}
