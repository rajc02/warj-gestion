"use client";

import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { AvisoForm } from "@/components/ui/aviso-form";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { ConfirmarCambios } from "@/components/ui/confirmar-cambios";
import { Selector } from "@/components/ui/selector";
import { SelectorFecha } from "@/components/ui/selector-fecha";
import type { Cambio } from "@/lib/cambios";
import type { EstadoForm } from "@/lib/ajustes/comun";
import { cambiosDeCuenta } from "@/lib/ajustes/cuentas-cambios";
import { guardarCuenta } from "./acciones";

export type DatosCuentaForm = {
  id?: number;
  nombre: string;
  tipo: "banco" | "caja";
  saldoInicial: string;
  fechaSaldoInicial: string;
};

const TIPOS = [
  { valor: "banco", etiqueta: "Banco" },
  { valor: "caja", etiqueta: "Caja" },
];

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "");

export function FormularioCuenta({
  cuenta,
  hoy,
  onGuardada,
  onSinCambios,
  onCancelar,
}: {
  cuenta: DatosCuentaForm;
  hoy: string;
  onGuardada: (mensaje: string) => void;
  onSinCambios: () => void;
  onCancelar: () => void;
}) {
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(guardarCuenta, {});
  const [porConfirmar, setPorConfirmar] = useState<{ cambios: Cambio[]; datos: FormData } | null>(null);
  const e = estado.errores ?? {};
  const v = { ...cuenta, ...estado.valores };
  const editando = cuenta.id !== undefined;

  useEffect(() => {
    if (estado.ok) onGuardada(estado.ok);
  }, [estado, onGuardada]);

  // Crear no pide confirmación. Editar muestra antes → después; si lo escrito no
  // es válido se envía igual para que el servidor explique el error.
  function alEnviar(evento: FormEvent<HTMLFormElement>) {
    if (!editando) return;
    const datos = new FormData(evento.currentTarget);
    const cambios = cambiosDeCuenta(cuenta, {
      nombre: texto(datos, "nombre"),
      tipo: texto(datos, "tipo"),
      saldoInicial: texto(datos, "saldoInicial"),
      fechaSaldoInicial: texto(datos, "fechaSaldoInicial"),
    });
    if (cambios === null) return;
    evento.preventDefault();
    if (cambios.length === 0) onSinCambios();
    else setPorConfirmar({ cambios, datos });
  }

  return (
    <>
      <form action={accion} onSubmit={alEnviar} className="flex flex-col gap-4" noValidate>
        {editando ? <input type="hidden" name="id" value={cuenta.id} /> : null}
        <AvisoForm ok={estado.ok} error={estado.error} />
        <div className="grid gap-4 md:grid-cols-2">
          <Campo etiqueta="Nombre" name="nombre" defaultValue={v.nombre} error={e.nombre} placeholder="Ej.: BCP cuenta corriente" required />
          <Selector etiqueta="Tipo" name="tipo" opciones={TIPOS} defaultValue={v.tipo} error={e.tipo} />
          <Campo
            etiqueta="Saldo inicial (S/)"
            name="saldoInicial"
            inputMode="decimal"
            defaultValue={v.saldoInicial}
            error={e.saldoInicial}
            ayuda="Lo que tenía la cuenta en la fecha indicada. Desde ahí se calcula cada saldo."
            required
          />
          <SelectorFecha etiqueta="Fecha del saldo inicial" name="fechaSaldoInicial" defaultValue={v.fechaSaldoInicial || hoy} hoy={hoy} error={e.fechaSaldoInicial} />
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
