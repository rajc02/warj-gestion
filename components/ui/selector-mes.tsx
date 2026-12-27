"use client";

import { usePathname, useRouter } from "next/navigation";
import { etiquetaMes, mesAnterior, mesSiguiente } from "@/lib/mes";
import { Icono } from "./iconos";

// El mes vive en la dirección (?mes=2026-12): se puede copiar el enlace y
// al recargar la página no se pierde. Lo recibe resuelto desde el servidor.
export function SelectorMes({ mes }: { mes: string }) {
  const ruta = usePathname();
  const router = useRouter();
  const ir = (nuevo: string) => router.push(`${ruta}?mes=${nuevo}`);

  const botones =
    "flex size-11 items-center justify-center rounded-xl text-texto hover:bg-fondo focus-visible:outline-2 focus-visible:outline-primario";

  return (
    <div
      role="group"
      aria-label="Mes"
      className="flex h-11 items-center rounded-xl border border-borde bg-tarjeta"
    >
      <button type="button" onClick={() => ir(mesAnterior(mes))} aria-label="Mes anterior" className={botones}>
        <Icono nombre="izquierda" tamano={18} />
      </button>
      <span aria-live="polite" className="min-w-36 text-center text-sm font-semibold">
        {etiquetaMes(mes)}
      </span>
      <button type="button" onClick={() => ir(mesSiguiente(mes))} aria-label="Mes siguiente" className={botones}>
        <Icono nombre="derecha" tamano={18} />
      </button>
    </div>
  );
}
