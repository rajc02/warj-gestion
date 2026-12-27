import type { Metadata } from "next";
import { EncabezadoPagina } from "@/components/ui/encabezado-pagina";
import { Proximamente } from "@/components/ui/proximamente";

export const metadata: Metadata = { title: "Cotizaciones" };

export default function Pagina() {
  return (
    <>
      <EncabezadoPagina titulo="Cotizaciones" />
      <Proximamente texto="Aquí crearás y revisarás tus cotizaciones, con su PDF." />
    </>
  );
}
