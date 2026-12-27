import type { Metadata } from "next";
import { Proximamente } from "@/components/ui/proximamente";

export const metadata: Metadata = { title: "Seguridad · Ajustes" };

export default function Pagina() {
  return <Proximamente texto="Aquí podrás cambiar tu contraseña." />;
}
