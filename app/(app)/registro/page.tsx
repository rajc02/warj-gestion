import type { Metadata } from "next";
import { Suspense } from "react";
import { MesDeLaPagina } from "@/components/mes-de-la-pagina";
import { EncabezadoPagina } from "@/components/ui/encabezado-pagina";
import { Proximamente } from "@/components/ui/proximamente";

export const metadata: Metadata = { title: "Registro diario" };

export default function Registro({ searchParams }: PageProps<"/registro">) {
  return (
    <>
      <EncabezadoPagina
        titulo="Registro diario"
        acciones={
          <Suspense fallback={<div className="h-11 w-56" />}>
            <MesDeLaPagina searchParams={searchParams} />
          </Suspense>
        }
      />
      <Proximamente texto="Aquí registrarás tus ingresos, gastos y transferencias, con la foto de cada comprobante." />
    </>
  );
}
