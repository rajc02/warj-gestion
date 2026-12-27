"use client";

import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { AvisoForm } from "@/components/ui/aviso-form";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { ConfirmarCambios } from "@/components/ui/confirmar-cambios";
import { Interruptor } from "@/components/ui/interruptor";
import { Selector } from "@/components/ui/selector";
import type { Cambio } from "@/lib/cambios";
import type { EstadoForm } from "@/lib/ajustes/comun";
import { cambiosDeGastoFijo } from "@/lib/ajustes/gastos-fijos-cambios";
import { desglosarGastoConIgv, formatearSoles, leerMonto } from "@/lib/dinero";
import { ayudaDiaDelMes } from "@/lib/fechas";
import { guardarGastoFijo } from "./acciones";

export type DatosGastoFijoForm = {
  id?: number;
  detalle: string;
  categoriaId: string;
  monto: string;
  dia: string;
  cuentaId: string;
  conIgv: boolean;
};

export type Opcion = { id: number; nombre: string; activa: boolean };

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "");

// Solo las activas, más la que ya tenía el gasto fijo aunque se haya desactivado
// (para poder ver cuál es y conservarla).
function opciones(todas: readonly Opcion[], actual: string) {
  return todas
    .filter((o) => o.activa || String(o.id) === actual)
    .map((o) => ({ valor: String(o.id), etiqueta: o.activa ? o.nombre : `${o.nombre} (inactiva)` }));
}

export function FormularioGastoFijo({
  gasto,
  categorias,
  cuentas,
  onGuardada,
  onSinCambios,
  onCancelar,
}: {
  gasto: DatosGastoFijoForm;
  categorias: readonly Opcion[];
  cuentas: readonly Opcion[];
  onGuardada: (mensaje: string) => void;
  onSinCambios: () => void;
  onCancelar: () => void;
}) {
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(guardarGastoFijo, {});
  const [porConfirmar, setPorConfirmar] = useState<{ cambios: Cambio[]; datos: FormData } | null>(null);
  const e = estado.errores ?? {};
  const v = { ...gasto, ...estado.valores, conIgv: estado.valores ? estado.valores.conIgv === "true" : gasto.conIgv };
  const editando = gasto.id !== undefined;

  // Estos tres cambian lo que se muestra debajo de los campos mientras escribes.
  const [dia, setDia] = useState(v.dia);
  const [monto, setMonto] = useState(v.monto);
  const [conIgv, setConIgv] = useState(v.conIgv);

  useEffect(() => {
    if (estado.ok) onGuardada(estado.ok);
  }, [estado, onGuardada]);

  const montoLeido = leerMonto(monto);
  const desglose =
    conIgv && montoLeido.ok && montoLeido.monto.gt(0) ? desglosarGastoConIgv(montoLeido.monto) : null;
  const ayudaMonto = desglose
    ? `Base ${formatearSoles(desglose.base)} + IGV ${formatearSoles(desglose.igv)} = ${formatearSoles(desglose.total)}`
    : conIgv
      ? "Escribe el total que pagas cada mes, con IGV incluido."
      : "El total que pagas cada mes.";
  const ayudaDia = ayudaDiaDelMes(Number(dia)) ?? "Del 1 al 31.";

  const nombres = {
    categorias: Object.fromEntries(categorias.map((c) => [String(c.id), c.nombre])),
    cuentas: Object.fromEntries(cuentas.map((c) => [String(c.id), c.nombre])),
  };

  // Crear no pide confirmación. Editar muestra antes → después; si lo escrito no
  // es válido se envía igual para que el servidor explique el error.
  function alEnviar(evento: FormEvent<HTMLFormElement>) {
    if (!editando) return;
    const datos = new FormData(evento.currentTarget);
    const cambios = cambiosDeGastoFijo(
      gasto,
      {
        detalle: texto(datos, "detalle"),
        categoriaId: texto(datos, "categoriaId"),
        monto: texto(datos, "monto"),
        dia: texto(datos, "dia"),
        cuentaId: texto(datos, "cuentaId"),
        conIgv: texto(datos, "conIgv") === "true",
      },
      nombres,
    );
    if (cambios === null) return;
    evento.preventDefault();
    if (cambios.length === 0) onSinCambios();
    else setPorConfirmar({ cambios, datos });
  }

  const sinOpciones = (que: string, donde: string) => `No hay ${que} activas. Créalas en Ajustes → ${donde}.`;
  const opcionesCategoria = opciones(categorias, v.categoriaId);
  const opcionesCuenta = opciones(cuentas, v.cuentaId);

  return (
    <>
      <form action={accion} onSubmit={alEnviar} className="flex flex-col gap-4" noValidate>
        {editando ? <input type="hidden" name="id" value={gasto.id} /> : null}
        <input type="hidden" name="conIgv" value={conIgv ? "true" : "false"} />
        <AvisoForm ok={estado.ok} error={estado.error} />
        <div className="grid gap-4 md:grid-cols-2">
          <Campo etiqueta="Detalle" name="detalle" defaultValue={v.detalle} error={e.detalle} placeholder="Ej.: Alquiler del local" className="md:col-span-2" required />
          <Selector
            etiqueta="Categoría"
            name="categoriaId"
            opciones={opcionesCategoria}
            defaultValue={v.categoriaId}
            error={e.categoriaId}
            placeholder="Elige una categoría"
            ayuda={opcionesCategoria.length === 0 ? sinOpciones("categorías de gasto", "Categorías") : undefined}
          />
          <Selector
            etiqueta="Cuenta"
            name="cuentaId"
            opciones={opcionesCuenta}
            defaultValue={v.cuentaId}
            error={e.cuentaId}
            placeholder="Elige una cuenta"
            ayuda={opcionesCuenta.length === 0 ? sinOpciones("cuentas", "Cuentas") : undefined}
          />
          <Campo
            etiqueta="Monto mensual (S/)"
            name="monto"
            inputMode="decimal"
            value={monto}
            onChange={(ev) => setMonto(ev.target.value)}
            error={e.monto}
            ayuda={ayudaMonto}
            required
          />
          <Campo
            etiqueta="Día del mes"
            name="dia"
            inputMode="numeric"
            value={dia}
            onChange={(ev) => setDia(ev.target.value)}
            error={e.dia}
            ayuda={ayudaDia}
            required
          />
          <div className="md:col-span-2">
            <Interruptor etiqueta="Lleva IGV (el monto ya lo incluye)" activado={conIgv} onCambio={setConIgv} />
          </div>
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
