import type { Metadata } from "next";
import { EncabezadoPagina } from "@/components/ui/encabezado-pagina";
import { Proximamente } from "@/components/ui/proximamente";

export const metadata: Metadata = { title: "Clientes" };

export default function Pagina() {
  return (
    <>
      <EncabezadoPagina titulo="Clientes" />
      <Proximamente texto="Aquí tendrás tu cartera de clientes, con búsqueda por RUC o DNI." />
    </>
  );
}
