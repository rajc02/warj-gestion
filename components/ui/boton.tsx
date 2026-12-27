import type { ButtonHTMLAttributes } from "react";

type Variante = "primario" | "secundario";

const ESTILOS: Record<Variante, string> = {
  primario: "bg-primario text-white hover:bg-[#1e44b0]",
  secundario: "border border-borde bg-tarjeta text-texto hover:bg-fondo",
};

export function Boton({
  variante = "primario",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return (
    <button
      type={type}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primario disabled:cursor-not-allowed disabled:opacity-60 ${ESTILOS[variante]} ${className}`}
      {...props}
    />
  );
}
