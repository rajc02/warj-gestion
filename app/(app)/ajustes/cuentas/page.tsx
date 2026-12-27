import type { Metadata } from "next";
import { Proximamente } from "@/components/ui/proximamente";

export const metadata: Metadata = { title: "Cuentas · Ajustes" };

export default function Pagina() {
  return <Proximamente texto="Aquí configurarás tus cuentas y su saldo inicial." />;
}
