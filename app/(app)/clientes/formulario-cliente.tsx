"use client";

import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { AvisoForm } from "@/components/ui/aviso-form";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { ConfirmarCambios } from "@/components/ui/confirmar-cambios";
import type { Cambio } from "@/lib/cambios";
import type { EstadoForm } from "@/lib/comun/formulario";
import { cambiosDeCliente } from "@/lib/clientes/clientes-cambios";
import { ETIQUETA_DOC, type TipoDoc } from "@/lib/clientes/documento";
import { guardarCliente } from "./acciones";

type Datos = { nombre: string; contacto: string; telefono: string; email: string };

// Nuevo: llega con lo que propuso SUNAT/RENIEC (o vacío si se escribe a mano).
// Editar: el documento no se puede cambiar, así que solo se muestra.
export type EntradaCliente =
  | {
      modo: "nuevo";
      documento: { tipo: TipoDoc; numero: string };
      nombre: string;
      direccionFiscal: string;
      estadoSunat: string;
      condicionSunat: string;
    }
  | { modo: "editar"; id: number; documento: { tipo: TipoDoc; numero: string }; datos: Datos };

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "");

export function FormularioCliente({
  entrada,
  onGuardado,
  onSinCambios,
  onCancelar,
  onCambiarDocumento,
}: {
  entrada: EntradaCliente;
  onGuardado: (mensaje: string, id: number | undefined) => void;
  onSinCambios: () => void;
  onCancelar: () => void;
  // Solo al crear: volver a escribir otro documento.
  onCambiarDocumento?: () => void;
}) {
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(guardarCliente, {});
  const [porConfirmar, setPorConfirmar] = useState<{ cambios: Cambio[]; datos: FormData } | null>(null);
  const e = estado.errores ?? {};
  const inicial =
    entrada.modo === "editar"
      ? entrada.datos
      : { nombre: entrada.nombre, contacto: "", telefono: "", email: "" };
  const v = { ...inicial, direccionFiscal: entrada.modo === "nuevo" ? entrada.direccionFiscal : "", ...estado.valores };
  const { documento } = entrada;

  useEffect(() => {
    if (estado.ok) onGuardado(estado.ok, estado.id);
  }, [estado, onGuardado]);

  function alEnviar(evento: FormEvent<HTMLFormElement>) {
    if (entrada.modo !== "editar") return;
    const datos = new FormData(evento.currentTarget);
    const cambios = cambiosDeCliente(entrada.datos, {
      nombre: texto(datos, "nombre"),
      contacto: texto(datos, "contacto"),
      telefono: texto(datos, "telefono"),
      email: texto(datos, "email"),
    });
    if (cambios === null) return;
    evento.preventDefault();
    if (cambios.length === 0) onSinCambios();
    else setPorConfirmar({ cambios, datos });
  }

  return (
    <>
      <form action={accion} onSubmit={alEnviar} className="flex flex-col gap-4" noValidate>
        {entrada.modo === "editar" ? <input type="hidden" name="id" value={entrada.id} /> : null}
        <input type="hidden" name="documento" value={documento.numero} />
        {entrada.modo === "nuevo" ? (
          <>
            <input type="hidden" name="estadoSunat" value={entrada.estadoSunat} />
            <input type="hidden" name="condicionSunat" value={entrada.condicionSunat} />
          </>
        ) : null}
        <AvisoForm ok={estado.ok} error={estado.error ?? e.documento} />

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-fondo px-3.5 py-2.5 text-sm">
          <span>
            <span className="font-semibold text-texto-suave">{ETIQUETA_DOC[documento.tipo]}</span>{" "}
            <span className="font-bold">{documento.numero}</span>
            {entrada.modo === "editar" ? <span className="ml-2 text-[13px] text-texto-suave">No se puede cambiar</span> : null}
          </span>
          {onCambiarDocumento ? (
            <button type="button" onClick={onCambiarDocumento} className="text-[13px] font-semibold text-primario hover:underline">
              Cambiar documento
            </button>
          ) : null}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Campo
            etiqueta={documento.tipo === "ruc" ? "Razón social" : "Apellidos y nombres"}
            name="nombre"
            defaultValue={v.nombre}
            error={e.nombre}
            className="md:col-span-2"
            required
          />
          {entrada.modo === "nuevo" && documento.tipo === "ruc" ? (
            <Campo
              etiqueta="Dirección fiscal"
              name="direccionFiscal"
              defaultValue={v.direccionFiscal}
              error={e.direccionFiscal}
              ayuda="Opcional. Puedes agregar más direcciones después, en su ficha."
              className="md:col-span-2"
            />
          ) : null}
          <Campo etiqueta="Contacto" name="contacto" defaultValue={v.contacto} error={e.contacto} placeholder="Ej.: Lic. Ana Torres" />
          <Campo etiqueta="Teléfono" name="telefono" inputMode="tel" defaultValue={v.telefono} error={e.telefono} />
          <Campo etiqueta="Correo" name="email" type="email" inputMode="email" defaultValue={v.email} error={e.email} className="md:col-span-2" />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Boton variante="secundario" onClick={onCancelar} disabled={pendiente}>
            Cancelar
          </Boton>
          <Boton type="submit" disabled={pendiente}>
            {pendiente ? "Guardando…" : "Guardar"}
          </Boton>
        </div>
      </form>

      <ConfirmarCambios
        abierto={porConfirmar !== null}
        cambios={porConfirmar?.cambios ?? []}
        pendiente={pendiente}
        onVolver={() => setPorConfirmar(null)}
        onConfirmar={() => {
          const datos = porConfirmar?.datos;
          setPorConfirmar(null);
          if (datos) startTransition(() => accion(datos));
        }}
      />
    </>
  );
}
