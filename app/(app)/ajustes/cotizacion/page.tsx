import type { Metadata } from "next";
import { Proximamente } from "@/components/ui/proximamente";

export const metadata: Metadata = { title: "Cotización · Ajustes" };

export default function Pagina() {
  return <Proximamente texto="Aquí definirás el número con que empieza el año, la validez y las condiciones por defecto." />;
}
