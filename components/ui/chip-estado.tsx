import type { ReactNode } from "react";

export type TonoChip = "neutro" | "primario" | "exito" | "aviso" | "error";

const TONOS: Record<TonoChip, string> = {
  neutro: "bg-fondo text-texto-suave border border-borde",
  primario: "bg-primario-suave text-primario",
  exito: "bg-exito/10 text-exito",
  aviso: "bg-aviso-fondo text-aviso",
  error: "bg-error-fondo text-error",
};

export function ChipEstado({
  tono = "neutro",
  children,
}: {
  tono?: TonoChip;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${TONOS[tono]}`}
    >
      {children}
    </span>
  );
}
