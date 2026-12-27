import type { Metadata } from "next";
import { Proximamente } from "@/components/ui/proximamente";

export const metadata: Metadata = { title: "Categorías · Ajustes" };

export default function Pagina() {
  return <Proximamente texto="Aquí agregarás, renombrarás y desactivarás las categorías de gastos e ingresos." />;
}
