import { Icono } from "./iconos";

// Aún no busca: se activa cuando existan clientes, cotizaciones y proyectos.
export function BuscadorGlobal() {
  return (
    <label
      title="Pronto podrás buscar desde aquí"
      className="flex h-11 w-full items-center gap-2 rounded-xl border border-borde bg-tarjeta px-3.5 text-sm text-texto-suave md:w-80"
    >
      <Icono nombre="buscar" tamano={18} />
      <input
        type="search"
        disabled
        aria-label="Buscar cliente, cotización o proyecto"
        placeholder="Buscar cliente, cotización o proyecto"
        className="w-full cursor-not-allowed bg-transparent text-texto outline-none placeholder:text-texto-suave"
      />
    </label>
  );
}
