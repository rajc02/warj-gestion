"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icono } from "./iconos";

// Usa <dialog> nativo: el navegador atrapa el foco, bloquea el fondo y cierra con
// Escape. El contenido solo existe mientras está abierto, así cada vez que se abre
// los formularios empiezan limpios.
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
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    const dialogo = ref.current;
    if (abierto && dialogo && !dialogo.open) dialogo.showModal();
    if (!abierto && dialogo?.open) dialogo.close();
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      onClose={onCerrar}
      // Un clic en el fondo oscuro llega al propio <dialog>, no a su contenido.
      onClick={(e) => e.target === ref.current && onCerrar()}
      className={`m-auto w-[calc(100%-2rem)] rounded-2xl border border-borde bg-tarjeta p-0 text-texto shadow-xl backdrop:bg-black/40 ${
        ancho === "sm" ? "max-w-md" : "max-w-xl"
      }`}
    >
      {abierto ? (
        <div className="p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <h2 id={idTitulo} className="text-lg font-bold">
              {titulo}
            </h2>
            <button
              type="button"
              onClick={onCerrar}
              aria-label="Cerrar"
              className="-mt-1 -mr-2 rounded-lg p-2 text-texto-suave hover:bg-fondo focus-visible:outline-2 focus-visible:outline-primario"
            >
              <Icono nombre="cerrar" />
            </button>
          </div>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}
