"use client";

import { useState, useTransition } from "react";
import { useAviso } from "@/components/ui/aviso";
import { Boton } from "@/components/ui/boton";
import { ChipEstado } from "@/components/ui/chip-estado";
import { ConfirmarAccion } from "@/components/ui/confirmar-accion";
import { Interruptor } from "@/components/ui/interruptor";
import { Modal } from "@/components/ui/modal";
import { NoSePuedeEliminar } from "@/components/ui/no-se-puede-eliminar";
import { formatearSoles } from "@/lib/dinero";
import { Tabla } from "@/components/ui/tabla";
import { cambiarEstado, eliminar } from "./acciones";
import { FormularioGastoFijo, type Opcion } from "./formulario-gasto-fijo";

export type GastoFijoFila = {
  id: number;
  detalle: string;
  categoriaId: number;
  categoria: string;
  monto: string; // "1180.00": total mensual (con IGV incluido si conIgv)
  dia: number;
  cuentaId: number;
  cuenta: string;
  conIgv: boolean;
  activo: boolean;
  // Dónde se usó ("3 cotizaciones"); null si nunca se usó y se puede eliminar.
  uso: string | null;
  // Avisos de la fila: "La cuenta está inactiva", etc. Vacío si todo está bien.
  avisos: string[];
};

type Dialogo =
  | { tipo: "formulario"; gasto: GastoFijoFila | null }
  | { tipo: "desactivar" | "reactivar" | "eliminar" | "no-eliminable"; gasto: GastoFijoFila }
  | null;

export function PanelGastosFijos({
  gastos,
  categorias,
  cuentas,
  soloLectura,
}: {
  gastos: GastoFijoFila[];
  categorias: Opcion[];
  cuentas: Opcion[];
  soloLectura: boolean;
}) {
  const avisar = useAviso();
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const [verInactivos, setVerInactivos] = useState(false);
  const [errorConfirmar, setErrorConfirmar] = useState<string>();
  const [pendiente, iniciar] = useTransition();

  const inactivos = gastos.filter((c) => !c.activo).length;
  const visibles = gastos.filter((c) => c.activo || verInactivos);
  const cerrar = () => {
    setDialogo(null);
    setErrorConfirmar(undefined);
  };

  const borrar = (gasto: GastoFijoFila) =>
    iniciar(async () => {
      const r = await eliminar(gasto.id);
      if (r.error) {
        setErrorConfirmar(r.error);
        return;
      }
      cerrar();
      avisar(r.ok ?? "Listo.");
    });

  const cambiar = (gasto: GastoFijoFila, activo: boolean) =>
    iniciar(async () => {
      const r = await cambiarEstado(gasto.id, activo);
      if (r.error) {
        setErrorConfirmar(r.error);
        return;
      }
      cerrar();
      avisar(r.ok ?? "Listo.");
    });

  const formulario = dialogo?.tipo === "formulario" ? dialogo.gasto : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Interruptor etiqueta={`Mostrar inactivos${inactivos ? ` (${inactivos})` : ""}`} activado={verInactivos} onCambio={setVerInactivos} />
        {soloLectura ? null : <Boton onClick={() => setDialogo({ tipo: "formulario", gasto: null })}>+ Nuevo gasto fijo</Boton>}
      </div>

      <Tabla
        claveFila={(c) => c.id}
        filas={visibles}
        vacio="Todavía no tienes gastos fijos."
        claseFila={(c) => (c.activo ? "" : "bg-fondo text-texto-suave")}
        columnas={[
          {
            clave: "detalle",
            titulo: "Detalle",
            celda: (c) => (
              <div className="flex flex-col items-start gap-1">
                <span className="font-semibold">{c.detalle}</span>
                {c.avisos.map((a) => (
                  <ChipEstado key={a} tono="aviso">
                    ⚠ {a}
                  </ChipEstado>
                ))}
              </div>
            ),
          },
          { clave: "categoria", titulo: "Categoría", celda: (c) => c.categoria },
          { clave: "cuenta", titulo: "Cuenta", celda: (c) => c.cuenta },
          {
            clave: "dia",
            titulo: "Día",
            alinear: "derecha",
            celda: (c) => (
              <span title={c.dia >= 29 ? "En los meses que no tienen ese día, se registra el último día del mes." : undefined}>
                {c.dia}
                {c.dia >= 29 ? "*" : ""}
              </span>
            ),
          },
          {
            clave: "monto",
            titulo: "Monto mensual",
            alinear: "derecha",
            celda: (c) => (
              <div className="whitespace-nowrap">
                {formatearSoles(c.monto)}
                {c.conIgv ? <div className="text-[12px] text-texto-suave">con IGV</div> : null}
              </div>
            ),
          },
          {
            clave: "estado",
            titulo: "Estado",
            celda: (c) => <ChipEstado tono={c.activo ? "exito" : "neutro"}>{c.activo ? "Activo" : "Inactivo"}</ChipEstado>,
          },
          {
            clave: "acciones",
            titulo: "",
            alinear: "derecha",
            celda: (c) =>
              soloLectura ? null : (
                <div className="flex items-center justify-end gap-2">
                  <Boton variante="secundario" className="h-9 px-3.5" onClick={() => setDialogo({ tipo: "formulario", gasto: c })}>
                    Editar
                  </Boton>
                  {c.activo ? (
                    <Boton variante="secundario" className="h-9 px-3.5" onClick={() => setDialogo({ tipo: "desactivar", gasto: c })}>
                      Desactivar
                    </Boton>
                  ) : (
                    <Boton variante="secundario" className="h-9 px-3.5" onClick={() => setDialogo({ tipo: "reactivar", gasto: c })}>
                      Reactivar
                    </Boton>
                  )}
                  <Boton
                    variante="secundario"
                    className="h-9 px-3.5 !text-error"
                    onClick={() => setDialogo({ tipo: c.uso ? "no-eliminable" : "eliminar", gasto: c })}
                  >
                    Eliminar
                  </Boton>
                </div>
              ),
          },
        ]}
      />

      {visibles.some((c) => c.dia >= 29) ? (
        <p className="text-[13px] text-texto-suave">
          * En los meses que no tienen ese día (por ejemplo, febrero), el gasto se registra el último día del mes.
        </p>
      ) : null}

      <Modal abierto={dialogo?.tipo === "formulario"} titulo={formulario ? "Editar gasto fijo" : "Nuevo gasto fijo"} onCerrar={cerrar}>
        {dialogo?.tipo === "formulario" ? (
          <FormularioGastoFijo
            categorias={categorias}
            cuentas={cuentas}
            gasto={
              formulario
                ? {
                    id: formulario.id,
                    detalle: formulario.detalle,
                    categoriaId: String(formulario.categoriaId),
                    monto: formulario.monto,
                    dia: String(formulario.dia),
                    cuentaId: String(formulario.cuentaId),
                    conIgv: formulario.conIgv,
                  }
                : { detalle: "", categoriaId: "", monto: "", dia: "", cuentaId: "", conIgv: false }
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
        titulo={dialogo?.tipo === "desactivar" ? `¿Desactivar “${dialogo.gasto.detalle}”?` : ""}
        textoConfirmar="Desactivar gasto fijo"
        pendiente={pendiente}
        error={errorConfirmar}
        onCancelar={cerrar}
        onConfirmar={() => dialogo?.tipo === "desactivar" && cambiar(dialogo.gasto, false)}
      >
        <p>
          Ya no se incluirá cuando generes los gastos del mes. Se conserva y puedes reactivarlo cuando quieras.
        </p>
      </ConfirmarAccion>

      <ConfirmarAccion
        abierto={dialogo?.tipo === "reactivar"}
        titulo={dialogo?.tipo === "reactivar" ? `¿Reactivar “${dialogo.gasto.detalle}”?` : ""}
        textoConfirmar="Reactivar gasto fijo"
        tono="primario"
        pendiente={pendiente}
        error={errorConfirmar}
        onCancelar={cerrar}
        onConfirmar={() => dialogo?.tipo === "reactivar" && cambiar(dialogo.gasto, true)}
      >
        <p>Volverá a aparecer para movimientos nuevos. Su historial no cambia.</p>
      </ConfirmarAccion>

      <ConfirmarAccion
        abierto={dialogo?.tipo === "eliminar"}
        titulo={dialogo?.tipo === "eliminar" ? `¿Eliminar “${dialogo.gasto.detalle}”?` : ""}
        textoConfirmar="Eliminar gasto fijo"
        pendiente={pendiente}
        error={errorConfirmar}
        onCancelar={cerrar}
        onConfirmar={() => dialogo?.tipo === "eliminar" && borrar(dialogo.gasto)}
      >
        <p>
          Se borrará para siempre. Como nunca se usó, no se pierde ningún historial, pero no se puede deshacer.
        </p>
      </ConfirmarAccion>

      <NoSePuedeEliminar
        abierto={dialogo?.tipo === "no-eliminable"}
        titulo="No se puede eliminar"
        onCerrar={cerrar}
        alternativa={
          dialogo?.tipo === "no-eliminable" && dialogo.gasto.activo
            ? { texto: "Desactivar gasto fijo", onClick: () => setDialogo({ tipo: "desactivar", gasto: dialogo.gasto }) }
            : undefined
        }
      >
        {dialogo?.tipo === "no-eliminable" ? (
          <p>
            “{dialogo.gasto.detalle}” ya se usó ({dialogo.gasto.uso}). Si lo eliminas, ese historial quedaría sin
            su gasto fijo.{" "}
            {dialogo.gasto.activo
              ? "Lo que sí puedes hacer es desactivarlo: ya no se incluirá al generar los gastos del mes y podrás reactivarlo."
              : "Ya está desactivado, y puedes reactivarlo cuando quieras."}
          </p>
        ) : null}
      </NoSePuedeEliminar>
    </div>
  );
}
