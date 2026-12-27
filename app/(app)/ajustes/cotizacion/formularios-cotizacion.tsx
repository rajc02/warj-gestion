"use client";

import { FichaEditable, type CampoFicha } from "@/components/ui/ficha-editable";
import { valoresCotizacionSchema } from "@/lib/ajustes/cotizacion-valores";
import { errorDeNumeroInicial, resumirNumeracion } from "@/lib/numeracion";
import { guardarNumeracion, guardarValoresPorDefecto } from "./acciones";

const CAMPOS_NUMERO: readonly CampoFicha[] = [
  {
    nombre: "numeroInicial",
    etiqueta: "Número inicial del año",
    inputMode: "numeric",
    ancho: "completo",
    ayuda: "Es el número con que empieza este año, mientras no tenga cotizaciones. Los demás años empiezan en 001.",
  },
];

export function FormularioNumeracion({
  numeroInicial,
  anio,
  mayorDelAnio,
  soloLectura,
}: {
  numeroInicial: number;
  anio: number;
  mayorDelAnio: number | null;
  soloLectura: boolean;
}) {
  const bloqueado = mayorDelAnio !== null;
  const bajoElCampo = (v: Record<string, string>) => {
    // Con cotizaciones el número es el que dice el sistema, no el escrito.
    const error = bloqueado ? null : errorDeNumeroInicial(v.numeroInicial ?? "", anio, mayorDelAnio);
    const r = resumirNumeracion({
      anio,
      numeroInicial: error ? numeroInicial : Number((v.numeroInicial ?? "").trim() || numeroInicial),
      mayorDelAnio,
    });
    return (
      <div className="flex flex-col gap-1.5">
        {r.explicacion ? (
          <p className="rounded-xl bg-aviso-fondo px-3.5 py-2.5 text-[13px] font-medium text-aviso">
            {r.explicacion}
          </p>
        ) : null}
        <p className="rounded-xl bg-primario-suave px-3.5 py-2.5 text-sm font-semibold text-primario" aria-live="polite">
          {error ? "Escribe un número válido para ver cómo quedará." : r.vistaPrevia}
        </p>
      </div>
    );
  };

  return (
    <FichaEditable
      campos={CAMPOS_NUMERO}
      valores={{ numeroInicial: String(numeroInicial) }}
      accion={guardarNumeracion}
      // Con cotizaciones en el año el campo queda bloqueado: no hay "Editar".
      soloLectura={soloLectura || bloqueado}
      normalizar={(v) =>
        errorDeNumeroInicial(v.numeroInicial ?? "", anio, mayorDelAnio) ? null : { numeroInicial: String(Number(v.numeroInicial)) }
      }
      resumen={bajoElCampo}
    />
  );
}

const CAMPOS_VALORES: readonly CampoFicha[] = [
  { nombre: "entrega", etiqueta: "Tiempo de entrega", placeholder: "Ej.: 3 días hábiles" },
  { nombre: "formaPago", etiqueta: "Forma de pago", placeholder: "Ej.: 50% adelanto, saldo contra entrega" },
  {
    nombre: "validezDias",
    etiqueta: "Validez (días)",
    inputMode: "numeric",
    ayuda: "Déjala vacía si tus cotizaciones no llevan validez.",
    formato: (v) => `${v} ${v === "1" ? "día" : "días"}`,
    vacio: "Sin validez",
  },
  { nombre: "observaciones", etiqueta: "Observaciones", tipo: "area", filas: 4 },
];

type ValoresTexto = { entrega: string; formaPago: string; validezDias: string; observaciones: string };

// Las mismas reglas del servidor: así se sabe si hay algo que confirmar o si
// conviene enviar ya y mostrar los errores.
const normalizarValores = (v: Record<string, string>) => {
  const r = valoresCotizacionSchema.safeParse(v);
  return r.success ? { ...r.data, validezDias: r.data.validezDias === null ? "" : String(r.data.validezDias) } : null;
};

export function FormularioValores({ valores, soloLectura }: { valores: ValoresTexto; soloLectura: boolean }) {
  return (
    <FichaEditable
      campos={CAMPOS_VALORES}
      valores={valores}
      accion={guardarValoresPorDefecto}
      soloLectura={soloLectura}
      normalizar={normalizarValores}
    />
  );
}
