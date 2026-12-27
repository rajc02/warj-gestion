"use client";

import * as Dialog from "@radix-ui/react-dialog";
import type { ReactNode } from "react";
import { Icono } from "./iconos";

// Se abre cerca de la parte superior (no centrado): así las listas y el
// calendario tienen espacio debajo del campo. Radix se encarga del foco atrapado, Escape, el fondo bloqueado y de apilar bien
// otros modales, desplegables y calendarios abiertos encima. El contenido solo
// existe mientras está abierto, así cada vez que se abre los formularios empiezan
// limpios.
export function Modal({
  abierto,
  titulo,
  onCerrar,
  children,
  ancho = "md",
}: {
  abierto: boolean;
  titulo: string;
  onCerrar: () => void;
  children: ReactNode;
  ancho?: "sm" | "md";
}) {
  return (
    <Dialog.Root open={abierto} onOpenChange={(open) => !open && onCerrar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className={`fixed top-[max(1rem,6vh)] left-1/2 z-50 max-h-[calc(100dvh-max(1rem,6vh)-1rem)] w-[calc(100%-2rem)] -translate-x-1/2 overflow-y-auto rounded-2xl border border-borde bg-tarjeta p-6 text-texto shadow-xl ${
            ancho === "sm" ? "max-w-md" : "max-w-xl"
          }`}
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <Dialog.Title className="text-lg font-bold">{titulo}</Dialog.Title>
            <Dialog.Close
              aria-label="Cerrar"
              className="-mt-1 -mr-2 rounded-lg p-2 text-texto-suave hover:bg-fondo focus-visible:outline-2 focus-visible:outline-primario"
            >
              <Icono nombre="cerrar" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
