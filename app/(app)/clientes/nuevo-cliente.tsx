"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { ChipEstado } from "@/components/ui/chip-estado";
import { textoDeSunat } from "@/lib/clientes/sunat";
import { buscarDocumentoAccion } from "./acciones";
import { FormularioCliente, type EntradaCliente } from "./formulario-cliente";

type Paso =
  | { tipo: "documento" }
  | { tipo: "datos"; entrada: Extract<EntradaCliente, { modo: "nuevo" }>; aviso: string | null; manual: string | null };

// Paso 1: escribir RUC o DNI y Enter. Paso 2: confirmar o completar los datos.
export function NuevoCliente({
  documentoInicial,
  onGuardado,
  onExistente,
  onCancelar,
}: {
  documentoInicial: string;
  onGuardado: (mensaje: string, id: number | undefined) => void;
  onExistente: (clienteId: number, activo: boolean) => void;
  onCancelar: () => void;
}) {
  const [paso, setPaso] = useState<Paso>({ tipo: "documento" });
  const [texto, setTexto] = useState(documentoInicial);
  const [error, setError] = useState<string>();
  const [buscando, iniciar] = useTransition();

  function buscar(evento: FormEvent) {
    evento.preventDefault();
    setError(undefined);
    iniciar(async () => {
      const r = await buscarDocumentoAccion(texto);
      if (r.tipo === "invalido" || r.tipo === "error") return setError(r.mensaje);
      if (r.tipo === "existente") return onExistente(r.clienteId, r.activo);
      if (r.tipo === "manual") {
        return setPaso({
          tipo: "datos",
          entrada: { modo: "nuevo", documento: r.documento, nombre: "", direccionFiscal: "", estadoSunat: "", condicionSunat: "" },
          aviso: null,
          manual: r.mensaje,
        });
      }
      setPaso({
        tipo: "datos",
        entrada: {
          modo: "nuevo",
          documento: r.documento,
          nombre: r.nombre,
          direccionFiscal: r.direccionFiscal,
          estadoSunat: r.estadoSunat,
          condicionSunat: r.condicionSunat,
        },
        aviso: r.aviso,
        manual: null,
      });
    });
  }

  if (paso.tipo === "documento") {
    return (
      <form onSubmit={buscar} className="flex flex-col gap-4" noValidate>
        <Campo
          etiqueta="RUC o DNI"
          name="documento"
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          error={error}
          ayuda="Escribe el número y presiona Enter. Si ya es cliente, abrimos su ficha; si no, buscamos sus datos en SUNAT o RENIEC."
        />
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Boton variante="secundario" onClick={onCancelar} disabled={buscando}>
            Cancelar
          </Boton>
          <Boton type="submit" disabled={buscando}>
            {buscando ? "Buscando…" : "Buscar"}
          </Boton>
        </div>
      </form>
    );
  }

  const sunat = textoDeSunat(paso.entrada.estadoSunat, paso.entrada.condicionSunat);
  return (
    <div className="flex flex-col gap-4">
      {paso.manual ? (
        <p role="status" className="rounded-xl bg-aviso-fondo px-3.5 py-3 text-sm font-medium text-aviso">
          {paso.manual}
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-texto-suave">Datos encontrados. Revísalos y completa el contacto.</span>
          {sunat ? <ChipEstado tono={paso.aviso ? "aviso" : "exito"}>{sunat}</ChipEstado> : null}
        </div>
      )}
      {paso.aviso ? (
        <p role="status" className="rounded-xl bg-aviso-fondo px-3.5 py-3 text-sm font-medium text-aviso">
          {paso.aviso}
        </p>
      ) : null}
      <FormularioCliente
        entrada={paso.entrada}
        onGuardado={onGuardado}
        onSinCambios={onCancelar}
        onCancelar={onCancelar}
        onCambiarDocumento={() => setPaso({ tipo: "documento" })}
      />
    </div>
  );
}
