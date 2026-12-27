"use client";

import { FichaEditable, type CampoFicha } from "@/components/ui/ficha-editable";
import { empresaSchema } from "@/lib/ajustes/empresa";
import { guardarDatosEmpresa } from "./acciones";

type Datos = {
  ruc: string;
  razonSocial: string;
  direccion: string;
  telefono: string;
  cuentasTextoPdf: string;
};

const CAMPOS: readonly CampoFicha[] = [
  { nombre: "razonSocial", etiqueta: "Razón social" },
  { nombre: "ruc", etiqueta: "RUC", inputMode: "numeric" },
  { nombre: "direccion", etiqueta: "Dirección" },
  { nombre: "telefono", etiqueta: "Teléfonos" },
  {
    nombre: "cuentasTextoPdf",
    etiqueta: "Cuentas bancarias del PDF",
    tipo: "area",
    ayuda: "Una cuenta por línea. Sale tal cual al pie de la cotización.",
  },
];

// Las mismas reglas del servidor, para saber si hay algo que confirmar o si
// conviene enviar ya y mostrar los errores.
const normalizar = (v: Record<string, string>) => {
  const r = empresaSchema.safeParse(v);
  return r.success ? r.data : null;
};

export function FormularioEmpresa({ datos, soloLectura }: { datos: Datos; soloLectura: boolean }) {
  return (
    <FichaEditable
      campos={CAMPOS}
      valores={datos}
      accion={guardarDatosEmpresa}
      soloLectura={soloLectura}
      normalizar={normalizar}
    />
  );
}
