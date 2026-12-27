export type NombreIcono =
  | "inicio"
  | "cotizaciones"
  | "proyectos"
  | "registro"
  | "clientes"
  | "ajustes";

export type ItemMenu = { href: string; etiqueta: string; icono: NombreIcono };

// Solo los módulos de la fase 1. Facturación, Reportes y Conciliación
// aparecen recién en sus fases, no antes.
export const ITEMS_MENU: readonly ItemMenu[] = [
  { href: "/", etiqueta: "Inicio", icono: "inicio" },
  { href: "/cotizaciones", etiqueta: "Cotizaciones", icono: "cotizaciones" },
  { href: "/proyectos", etiqueta: "Proyectos", icono: "proyectos" },
  { href: "/registro", etiqueta: "Registro diario", icono: "registro" },
  { href: "/clientes", etiqueta: "Clientes", icono: "clientes" },
];

export const ITEM_AJUSTES: ItemMenu = {
  href: "/ajustes",
  etiqueta: "Ajustes",
  icono: "ajustes",
};

// "/" solo está activo en el inicio; las demás rutas también cuentan sus subrutas
// (/clientes/12), pero no una ruta que solo empiece igual (/clientes-viejos).
export function rutaActiva(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
