import type { ReactNode } from "react";
import { BuscadorGlobal } from "./buscador-global";

export function EncabezadoPagina({
  titulo,
  subtitulo,
  acciones,
}: {
  titulo: string;
  subtitulo?: string;
  acciones?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        {subtitulo ? <p className="text-sm font-medium text-texto-suave">{subtitulo}</p> : null}
        <h1 className="mt-0.5 text-[28px] leading-tight font-extrabold tracking-tight md:text-[32px]">
          {titulo}
        </h1>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <BuscadorGlobal />
        {acciones}
      </div>
    </div>
  );
}
