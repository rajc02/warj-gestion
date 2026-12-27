import type { Metadata } from "next";
import { Proximamente } from "@/components/ui/proximamente";

export const metadata: Metadata = { title: "Gastos fijos · Ajustes" };

export default function Pagina() {
  return <Proximamente texto="Aquí configurarás los gastos que se repiten cada mes." />;
}
