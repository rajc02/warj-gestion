"use client";

import { useState, useTransition } from "react";
import { useAviso } from "@/components/ui/aviso";
import { Boton } from "@/components/ui/boton";
import { ChipEstado } from "@/components/ui/chip-estado";
import { ConfirmarAccion } from "@/components/ui/confirmar-accion";
import { Interruptor } from "@/components/ui/interruptor";
import { Modal } from "@/components/ui/modal";
import { Tabla } from "@/components/ui/tabla";
import { formatearSoles } from "@/lib/dinero";
import { formatearFecha, leerFechaIso } from "@/lib/fechas";
import { cambiarEstado } from "./acciones";
import { FormularioCuenta } from "./formulario-cuenta";

export type CuentaFila = {
  id: number;
  nombre: string;
  tipo: "banco" | "caja";
  saldoInicial: string;
  fechaSaldoInicial: string; // aaaa-mm-dd
  activa: boolean;
};

type Dialogo =
  | { tipo: "formulario"; cuenta: CuentaFila | null }
  | { tipo: "desactivar" | "reactivar"; cuenta: CuentaFila }
  | null;

export function PanelCuentas({
  cuentas,
  hoy,
  soloLectura,
}: {
  cuentas: CuentaFila[];
  hoy: string;
  soloLectura: boolean;
}) {
  const avisar = useAviso();
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const [verInactivas, setVerInactivas] = useState(false);
  const [errorConfirmar, setErrorConfirmar] = useState<string>();
  const [pendiente, iniciar] = useTransition();

  const inactivas = cuentas.filter((c) => !c.activa).length;
  const visibles = cuentas.filter((c) => c.activa || verInactivas);
  const cerrar = () => {
    setDialogo(null);
    setErrorConfirmar(undefined);
  };

  const cambiar = (cuenta: CuentaFila, activa: boolean) =>
    iniciar(async () => {
      const r = await cambiarEstado(cuenta.id, activa);
      if (r.error) {
        setErrorConfirmar(r.error);
        return;
      }
      cerrar();
      avisar(r.ok ?? "Listo.");
    });

  const formulario = dialogo?.tipo === "formulario" ? dialogo.cuenta : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Interruptor etiqueta={`Mostrar inactivas${inactivas ? ` (${inactivas})` : ""}`} activado={verInactivas} onCambio={setVerInactivas} />
        {soloLectura ? null : <Boton onClick={() => setDialogo({ tipo: "formulario", cuenta: null })}>+ Nueva cuenta</Boton>}
      </div>

      <Tabla
        claveFila={(c) => c.id}
        filas={visibles}
        vacio="Todavía no tienes cuentas."
        claseFila={(c) => (c.activa ? "" : "bg-fondo text-texto-suave")}
        columnas={[
          { clave: "nombre", titulo: "Cuenta", celda: (c) => <span className="font-semibold">{c.nombre}</span> },
          { clave: "tipo", titulo: "Tipo", celda: (c) => <ChipEstado>{c.tipo === "banco" ? "Banco" : "Caja"}</ChipEstado> },
          {
            clave: "saldo",
            titulo: "Saldo inicial",
            alinear: "derecha",
            celda: (c) => <span className="whitespace-nowrap">{formatearSoles(c.saldoInicial)}</span>,
          },
          {
            clave: "fecha",
            titulo: "Al",
            celda: (c) => <span className="whitespace-nowrap">{formatearFecha(leerFechaIso(c.fechaSaldoInicial)!)}</span>,
          },
          {
            clave: "estado",
            titulo: "Estado",
            celda: (c) => <ChipEstado tono={c.activa ? "exito" : "neutro"}>{c.activa ? "Activa" : "Inactiva"}</ChipEstado>,
          },
          {
            clave: "acciones",
            titulo: "",
            alinear: "derecha",
            celda: (c) =>
              soloLectura ? null : (
                <div className="flex items-center justify-end gap-2">
                  <Boton variante="secundario" className="h-9 px-3.5" onClick={() => setDialogo({ tipo: "formulario", cuenta: c })}>
                    Editar
                  </Boton>
                  {c.activa ? (
                    <Boton variante="secundario" className="h-9 px-3.5" onClick={() => setDialogo({ tipo: "desactivar", cuenta: c })}>
                      Desactivar
                    </Boton>
                  ) : (
                    <Boton variante="secundario" className="h-9 px-3.5" onClick={() => setDialogo({ tipo: "reactivar", cuenta: c })}>
                      Reactivar
                    </Boton>
                  )}
                </div>
              ),
          },
        ]}
      />

      <Modal abierto={dialogo?.tipo === "formulario"} titulo={formulario ? "Editar cuenta" : "Nueva cuenta"} onCerrar={cerrar}>
        {dialogo?.tipo === "formulario" ? (
          <FormularioCuenta
            hoy={hoy}
            cuenta={
              formulario
                ? { id: formulario.id, nombre: formulario.nombre, tipo: formulario.tipo, saldoInicial: formulario.saldoInicial, fechaSaldoInicial: formulario.fechaSaldoInicial }
                : { nombre: "", tipo: "banco", saldoInicial: "", fechaSaldoInicial: "" }
            }
            onGuardada={(mensaje) => {
              cerrar();
              avisar(mensaje);
            }}
            onSinCambios={() => {
              cerrar();
              avisar("No hiciste cambios.");
            }}
            onCancelar={cerrar}
          />
        ) : null}
      </Modal>

      <ConfirmarAccion
        abierto={dialogo?.tipo === "desactivar"}
        titulo={dialogo?.tipo === "desactivar" ? `¿Desactivar “${dialogo.cuenta.nombre}”?` : ""}
        textoConfirmar="Desactivar cuenta"
        pendiente={pendiente}
        error={errorConfirmar}
        onCancelar={cerrar}
        onConfirmar={() => dialogo?.tipo === "desactivar" && cambiar(dialogo.cuenta, false)}
      >
        <p>
          Ya no aparecerá para movimientos nuevos. Su historial se conserva y puedes reactivarla cuando quieras.
        </p>
      </ConfirmarAccion>

      <ConfirmarAccion
        abierto={dialogo?.tipo === "reactivar"}
        titulo={dialogo?.tipo === "reactivar" ? `¿Reactivar “${dialogo.cuenta.nombre}”?` : ""}
        textoConfirmar="Reactivar cuenta"
        tono="primario"
        pendiente={pendiente}
        error={errorConfirmar}
        onCancelar={cerrar}
        onConfirmar={() => dialogo?.tipo === "reactivar" && cambiar(dialogo.cuenta, true)}
      >
        <p>Volverá a aparecer para movimientos nuevos. Su historial no cambia.</p>
      </ConfirmarAccion>
    </div>
  );
}
