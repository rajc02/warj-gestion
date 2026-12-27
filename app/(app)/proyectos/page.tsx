import type { Metadata } from "next";
import { EncabezadoPagina } from "@/components/ui/encabezado-pagina";
import { Proximamente } from "@/components/ui/proximamente";

export const metadata: Metadata = { title: "Proyectos" };

export default function Pagina() {
  return (
    <>
      <EncabezadoPagina titulo="Proyectos" />
      <Proximamente texto="Aquí verás cada proyecto con lo cotizado, lo facturado, lo gastado y la ganancia." />
    </>
  );
}
