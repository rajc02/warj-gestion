import type { Metadata } from "next";
import { Proximamente } from "@/components/ui/proximamente";

export const metadata: Metadata = { title: "APIsPERU · Ajustes" };

export default function Pagina() {
  return <Proximamente texto="Aquí verás si la consulta de RUC y DNI está configurada." />;
}
