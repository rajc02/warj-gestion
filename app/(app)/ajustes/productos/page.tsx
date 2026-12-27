import type { Metadata } from "next";
import { Proximamente } from "@/components/ui/proximamente";

export const metadata: Metadata = { title: "Productos · Ajustes" };

export default function Pagina() {
  return <Proximamente texto="Aquí mantendrás tu catálogo de productos con su precio base." />;
}
