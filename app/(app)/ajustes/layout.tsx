import type { ReactNode } from "react";
import { EncabezadoPagina } from "@/components/ui/encabezado-pagina";
import { Pestanas } from "@/components/ui/pestanas";

const SECCIONES = [
  { href: "/ajustes/empresa", etiqueta: "Empresa" },
  { href: "/ajustes/cuentas", etiqueta: "Cuentas" },
  { href: "/ajustes/categorias", etiqueta: "Categorías" },
  { href: "/ajustes/productos", etiqueta: "Productos" },
  { href: "/ajustes/gastos-fijos", etiqueta: "Gastos fijos" },
  { href: "/ajustes/cotizacion", etiqueta: "Cotización" },
  { href: "/ajustes/integraciones", etiqueta: "APIsPERU" },
  { href: "/ajustes/seguridad", etiqueta: "Seguridad" },
] as const;

export default function LayoutAjustes({ children }: { children: ReactNode }) {
  return (
    <>
      <EncabezadoPagina titulo="Ajustes" />
      <Pestanas items={SECCIONES} etiqueta="Secciones de Ajustes" />
      {children}
    </>
  );
}
