import type { Metadata } from "next";
import { Suspense } from "react";
import { MesDeLaPagina } from "@/components/mes-de-la-pagina";
import { EncabezadoPagina } from "@/components/ui/encabezado-pagina";
import { Proximamente } from "@/components/ui/proximamente";

export const metadata: Metadata = { title: "Inicio" };

export default function Inicio({ searchParams }: PageProps<"/">) {
  return (
    <>
      <EncabezadoPagina
        titulo="Inicio"
        acciones={
          <Suspense fallback={<div className="h-11 w-56" />}>
            <MesDeLaPagina searchParams={searchParams} />
          </Suspense>
        }
      />
      <Proximamente texto="Aquí verás el resumen del mes: ventas, gastos, ganancia y lo que tienes pendiente." />
    </>
  );
}
