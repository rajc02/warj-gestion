"use client";

import type { ReactNode } from "react";
import { Boton } from "./boton";
import { Modal } from "./modal";

// Se muestra en lugar de la confirmación cuando algo ya se usó: explica por qué
// no se puede eliminar y ofrece desactivarlo, que sí es posible.
export function NoSePuedeEliminar({
  abierto,
  titulo,
  children,
  alternativa,
  onCerrar,
}: {
  abierto: boolean;
  titulo: string;
  children: ReactNode;
  alternativa?: { texto: string; onClick: () => void };
  onCerrar: () => void;
}) {
  return (
    <Modal abierto={abierto} titulo={titulo} onCerrar={onCerrar} ancho="sm">
      <div className="flex flex-col gap-5">
        <div className="text-sm leading-relaxed text-texto-suave">{children}</div>
        <div className="flex justify-end gap-2.5">
          <Boton variante="secundario" onClick={onCerrar}>
            Entendido
          </Boton>
          {alternativa ? <Boton onClick={alternativa.onClick}>{alternativa.texto}</Boton> : null}
        </div>
      </div>
    </Modal>
  );
}
