import { Tarjeta } from "./tarjeta";

// Marcador de las secciones que se construyen en las etapas siguientes.
export function Proximamente({ texto }: { texto: string }) {
  return (
    <Tarjeta className="flex flex-col items-start gap-1.5 p-8">
      <span className="rounded-full bg-aviso-fondo px-2.5 py-1 text-xs font-bold text-aviso">
        Próximamente
      </span>
      <p className="mt-1 text-base font-semibold">{texto}</p>
      <p className="text-sm text-texto-suave">Esta sección todavía está en construcción.</p>
    </Tarjeta>
  );
}
