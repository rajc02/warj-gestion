"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Boton } from "./boton";
import { Modal } from "./modal";

const ATRAS = "__atras__";

// Avisa antes de perder cambios sin guardar. Cubre tres formas de salir:
// cerrar o recargar la pestaña (aviso del navegador), un clic en un enlace de la
// aplicación (menú, pestañas) y el botón Atrás.
export function useProtegerSalida(activo: boolean) {
  const router = useRouter();
  const [destino, setDestino] = useState<string | null>(null);
  // Si la entrada extra del historial (la "guardia") sigue puesta.
  const guardia = useRef(false);

  useEffect(() => {
    if (!activo) return;

    const antesDeCerrar = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    const alHacerClic = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const enlace = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!enlace || (enlace.target && enlace.target !== "_self") || enlace.hasAttribute("download")) return;
      const url = new URL(enlace.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      e.preventDefault();
      e.stopPropagation();
      setDestino(url.pathname + url.search + url.hash);
    };

    // Atrás saca la guardia de la pila, así que se vuelve a poner para quedarse
    // en la pantalla mientras la persona decide.
    const ponerGuardia = () => {
      history.pushState(history.state, "", location.href);
      guardia.current = true;
    };
    const alRetroceder = () => {
      guardia.current = false;
      ponerGuardia();
      setDestino(ATRAS);
    };

    ponerGuardia();
    window.addEventListener("beforeunload", antesDeCerrar);
    window.addEventListener("popstate", alRetroceder);
    document.addEventListener("click", alHacerClic, true);
    return () => {
      window.removeEventListener("beforeunload", antesDeCerrar);
      window.removeEventListener("popstate", alRetroceder);
      document.removeEventListener("click", alHacerClic, true);
      // Se quita la entrada extra para que un solo Atrás vuelva a la pantalla anterior.
      if (guardia.current) {
        guardia.current = false;
        history.back();
      }
    };
  }, [activo]);

  return {
    pendiente: destino !== null,
    seguirEditando: () => setDestino(null),
    salir: () => {
      const a = destino;
      setDestino(null);
      if (a === ATRAS) {
        // La guardia y la pantalla actual: dos pasos atrás.
        guardia.current = false;
        history.go(-2);
      } else if (a) {
        // Reemplaza la guardia, para que Atrás desde el destino vuelva aquí sin escalas.
        guardia.current = false;
        router.replace(a);
      }
    },
  };
}

export function AvisoSalida({
  abierto,
  onSeguir,
  onSalir,
}: {
  abierto: boolean;
  onSeguir: () => void;
  onSalir: () => void;
}) {
  return (
    <Modal abierto={abierto} titulo="Tienes cambios sin guardar" onCerrar={onSeguir} ancho="sm">
      <div className="flex flex-col gap-5">
        <p className="text-sm leading-relaxed text-texto-suave">Si sales ahora, se perderán los cambios que hiciste.</p>
        <div className="flex justify-end gap-2.5">
          <Boton variante="secundario" onClick={onSalir}>
            Salir sin guardar
          </Boton>
          <Boton onClick={onSeguir}>Seguir editando</Boton>
        </div>
      </div>
    </Modal>
  );
}
