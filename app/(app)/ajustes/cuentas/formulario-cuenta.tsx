"use client";

import { useActionState, useEffect } from "react";
import { AvisoForm } from "@/components/ui/aviso-form";
import { Boton } from "@/components/ui/boton";
import { Campo, Selector } from "@/components/ui/campo";
import type { EstadoForm } from "@/lib/ajustes/comun";
import { guardarCuenta } from "./acciones";

export type DatosCuentaForm = {
  id?: number;
  nombre: string;
  tipo: "banco" | "caja";
  saldoInicial: string;
  fechaSaldoInicial: string;
};

export function FormularioCuenta({
  cuenta,
  hoy,
  onGuardada,
  onCancelar,
}: {
  cuenta: DatosCuentaForm;
  hoy: string;
  onGuardada: (mensaje: string) => void;
  onCancelar: () => void;
}) {
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(guardarCuenta, {});
  const e = estado.errores ?? {};
  const v = { ...cuenta, ...estado.valores };
  const editando = cuenta.id !== undefined;

  useEffect(() => {
    if (estado.ok) onGuardada(estado.ok);
  }, [estado, onGuardada]);

  return (
    <form action={accion} className="flex flex-col gap-4" noValidate>
      {editando ? <input type="hidden" name="id" value={cuenta.id} /> : null}
      <AvisoForm ok={estado.ok} error={estado.error} />
      <div className="grid gap-4 md:grid-cols-2">
        <Campo etiqueta="Nombre" name="nombre" defaultValue={v.nombre} error={e.nombre} placeholder="Ej.: BCP cuenta corriente" required />
        <Selector etiqueta="Tipo" name="tipo" defaultValue={v.tipo} error={e.tipo}>
          <option value="banco">Banco</option>
          <option value="caja">Caja</option>
        </Selector>
        <Campo
          etiqueta="Saldo inicial (S/)"
          name="saldoInicial"
          inputMode="decimal"
          defaultValue={v.saldoInicial}
          error={e.saldoInicial}
          ayuda="Lo que tenía la cuenta en la fecha de abajo. Desde ahí se calcula cada saldo."
          required
        />
        <Campo etiqueta="Fecha del saldo inicial" name="fechaSaldoInicial" type="date" defaultValue={v.fechaSaldoInicial || hoy} error={e.fechaSaldoInicial} required />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Boton type="submit" disabled={pendiente}>
          {pendiente ? "Guardando…" : "Guardar"}
        </Boton>
        <Boton variante="secundario" onClick={onCancelar} disabled={pendiente}>
          Cancelar
        </Boton>
      </div>
    </form>
  );
}
