import type { Metadata } from "next";
import { EncabezadoPagina } from "@/components/ui/encabezado-pagina";
import { Proximamente } from "@/components/ui/proximamente";

export const metadata: Metadata = { title: "Ajustes" };

export default function Pagina() {
  return (
    <>
      <EncabezadoPagina titulo="Ajustes" />
      <Proximamente texto="Aquí configurarás tu empresa, cuentas, categorías, productos y gastos fijos." />
    </>
  );
}
