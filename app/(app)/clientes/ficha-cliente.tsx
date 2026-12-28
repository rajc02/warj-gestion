"use client";

import { Boton } from "@/components/ui/boton";
import { ChipEstado } from "@/components/ui/chip-estado";
import { ETIQUETA_DOC, iniciales } from "@/lib/clientes/documento";
import { textoDeSunat } from "@/lib/clientes/sunat";
import type { ClienteFila, DireccionFila } from "./tipos";

// Los colores de los círculos del diseño aprobado, repartidos por id.
const COLORES = ["#DCE5FF", "#FFE8B3", "#D7F0E4", "#E6E1FF", "#FFE1E1", "#E9EBEF"];
export const colorDe = (id: number) => COLORES[id % COLORES.length];

export function Avatar({ cliente, tamano }: { cliente: Pick<ClienteFila, "id" | "nombre">; tamano: "lista" | "ficha" }) {
  const clase = tamano === "ficha" ? "size-14 rounded-[14px] text-[19px]" : "size-11 rounded-xl text-[15px]";
  return (
    <span
      aria-hidden="true"
      style={{ background: colorDe(cliente.id) }}
      className={`flex flex-none items-center justify-center font-extrabold text-texto ${clase}`}
    >
      {iniciales(cliente.nombre)}
    </span>
  );
}

const TIPO_DIRECCION = { fiscal: "Fiscal", obra: "Obra", otra: "Otra" } as const;

export type AccionFicha =
  | { tipo: "editar" }
  | { tipo: "desactivar" | "reactivar" | "eliminar" }
  | { tipo: "direccion"; direccion: DireccionFila | null }
  | { tipo: "quitar-direccion" | "principal"; direccion: DireccionFila };

export function FichaCliente({
  cliente,
  soloLectura,
  onAccion,
}: {
  cliente: ClienteFila;
  soloLectura: boolean;
  onAccion: (accion: AccionFicha) => void;
}) {
  const sunat = textoDeSunat(cliente.estadoSunat, cliente.condicionSunat);
  const sunatBien = cliente.estadoSunat.toUpperCase() === "ACTIVO" && cliente.condicionSunat.toUpperCase() === "HABIDO";
  const vacio = <span className="text-texto-suave">Sin completar</span>;

  return (
    <aside aria-label={`Ficha de ${cliente.nombre}`} className="flex flex-col gap-5 rounded-2xl border border-borde bg-tarjeta p-5 md:p-[22px]">
      <div className="flex items-center gap-3.5">
        <Avatar cliente={cliente} tamano="ficha" />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-tight font-extrabold break-words">{cliente.nombre}</h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-texto-suave">
            <span>
              {ETIQUETA_DOC[cliente.tipoDoc]} {cliente.numeroDoc}
            </span>
            {sunat ? <span className={`font-bold ${sunatBien ? "text-exito" : "text-aviso"}`}>· {sunat}</span> : null}
            {cliente.activo ? null : <ChipEstado>Inactivo</ChipEstado>}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {/* Se activa en la Etapa 3, cuando existan las cotizaciones. */}
            <Boton disabled title="Disponible cuando estén las cotizaciones" className="h-9 px-3.5 text-[13px]">
              Nueva cotización
            </Boton>
            {soloLectura ? null : (
              <Boton variante="secundario" className="h-9 px-3.5 text-[13px]" onClick={() => onAccion({ tipo: "editar" })}>
                Editar datos
              </Boton>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-[#F8F9FB] px-3.5 py-3">
        <p className="text-xs font-semibold text-texto-suave">Vendido · Por cobrar · Cotizaciones</p>
        <p className="mt-0.5 text-sm font-semibold text-texto-suave">Aún sin cotizaciones</p>
      </div>

      <section className="flex flex-col gap-1.5 text-sm">
        <h3 className="text-[13px] font-bold text-texto-suave">Contacto</h3>
        <p>{cliente.contacto || cliente.telefono ? [cliente.contacto, cliente.telefono].filter(Boolean).join(" · ") : vacio}</p>
        <p className={cliente.email ? "text-primario" : ""}>{cliente.email || vacio}</p>
      </section>

      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[13px] font-bold text-texto-suave">Direcciones</h3>
          {soloLectura ? null : (
            <Boton variante="secundario" className="h-8 px-3 text-[13px]" onClick={() => onAccion({ tipo: "direccion", direccion: null })}>
              + Agregar
            </Boton>
          )}
        </div>
        {cliente.direcciones.length === 0 ? (
          <p className="rounded-[10px] border border-[#EEF0F3] px-3 py-2.5 text-sm text-texto-suave">Sin dirección registrada</p>
        ) : (
          cliente.direcciones.map((d) => (
            <div key={d.id} className="flex flex-col gap-2 rounded-[10px] border border-[#EEF0F3] px-3 py-2.5 text-sm">
              <div className="flex items-start gap-2.5">
                <span
                  className={`mt-0.5 flex-none rounded-md px-1.5 py-0.5 text-[11.5px] font-extrabold ${
                    d.tipo === "fiscal" ? "bg-primario-suave text-primario" : "bg-[#F1F2F5] text-[#3F4652]"
                  }`}
                >
                  {TIPO_DIRECCION[d.tipo]}
                </span>
                <span className="min-w-0 flex-1 break-words">{d.direccion}</span>
                {d.principal ? <ChipEstado tono="primario">Principal</ChipEstado> : null}
              </div>
              {soloLectura ? null : (
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" className="text-[13px] font-semibold text-primario hover:underline" onClick={() => onAccion({ tipo: "direccion", direccion: d })}>
                    Editar
                  </button>
                  {d.principal ? null : (
                    <button type="button" className="text-[13px] font-semibold text-primario hover:underline" onClick={() => onAccion({ tipo: "principal", direccion: d })}>
                      Hacer principal
                    </button>
                  )}
                  <button type="button" className="text-[13px] font-semibold text-error hover:underline" onClick={() => onAccion({ tipo: "quitar-direccion", direccion: d })}>
                    Quitar
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </section>

      <section className="flex flex-col gap-1">
        <h3 className="text-[13px] font-bold text-texto-suave">Historial</h3>
        <p className="text-sm text-texto-suave">Aún sin cotizaciones</p>
      </section>

      <div className="flex flex-col gap-2.5">
        {soloLectura ? null : (
          <div className="flex flex-wrap justify-end gap-2">
            {cliente.activo ? (
              <Boton variante="secundario" className="h-9 px-3.5" onClick={() => onAccion({ tipo: "desactivar" })}>
                Desactivar
              </Boton>
            ) : (
              <Boton variante="secundario" className="h-9 px-3.5" onClick={() => onAccion({ tipo: "reactivar" })}>
                Reactivar
              </Boton>
            )}
            <Boton variante="secundario" className="h-9 px-3.5 !text-error" onClick={() => onAccion({ tipo: "eliminar" })}>
              Eliminar
            </Boton>
          </div>
        )}
      </div>
    </aside>
  );
}
