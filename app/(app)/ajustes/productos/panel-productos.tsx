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
import { FormularioProducto } from "./formulario-producto";

export type ProductoFila = {
  id: number;
  descripcion: string;
  unidad: string;
  precioBase: string; // "1250.50", sin IGV
  activo: boolean;
  // Dónde se usó ("3 cotizaciones"); null si nunca se usó y se puede eliminar.
  uso: string | null;
};

type Dialogo =
  | { tipo: "formulario"; producto: ProductoFila | null }
  | { tipo: "desactivar" | "reactivar" | "eliminar" | "no-eliminable"; producto: ProductoFila }
  | null;

export function PanelProductos({
  productos,
  soloLectura,
}: {
  productos: ProductoFila[];
  soloLectura: boolean;
}) {
  const avisar = useAviso();
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const [verInactivos, setVerInactivos] = useState(false);
  const [errorConfirmar, setErrorConfirmar] = useState<string>();
  const [pendiente, iniciar] = useTransition();

  const inactivos = productos.filter((c) => !c.activo).length;
  const visibles = productos.filter((c) => c.activo || verInactivos);
  const cerrar = () => {
    setDialogo(null);
    setErrorConfirmar(undefined);
  };

  const borrar = (producto: ProductoFila) =>
    iniciar(async () => {
      const r = await eliminar(producto.id);
      if (r.error) {
        setErrorConfirmar(r.error);
        return;
      }
      cerrar();
      avisar(r.ok ?? "Listo.");
    });

  const cambiar = (producto: ProductoFila, activo: boolean) =>
    iniciar(async () => {
      const r = await cambiarEstado(producto.id, activo);
      if (r.error) {
        setErrorConfirmar(r.error);
        return;
      }
      cerrar();
      avisar(r.ok ?? "Listo.");
    });

  const formulario = dialogo?.tipo === "formulario" ? dialogo.producto : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Interruptor etiqueta={`Mostrar inactivos${inactivos ? ` (${inactivos})` : ""}`} activado={verInactivos} onCambio={setVerInactivos} />
        {soloLectura ? null : <Boton onClick={() => setDialogo({ tipo: "formulario", producto: null })}>+ Nuevo producto</Boton>}
      </div>

      <Tabla
        claveFila={(c) => c.id}
        filas={visibles}
        vacio="Todavía no tienes productos."
        claseFila={(c) => (c.activo ? "" : "bg-fondo text-texto-suave")}
        columnas={[
          {
            clave: "descripcion",
            titulo: "Descripción",
            celda: (c) => <span className="line-clamp-2 max-w-md font-semibold whitespace-pre-line">{c.descripcion}</span>,
          },
          { clave: "unidad", titulo: "Unidad", celda: (c) => <span className="whitespace-nowrap">{c.unidad}</span> },
          {
            clave: "precio",
            titulo: "Precio base",
            alinear: "derecha",
            celda: (c) => <span className="whitespace-nowrap">{formatearSoles(c.precioBase)}</span>,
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
                  <Boton variante="secundario" className="h-9 px-3.5" onClick={() => setDialogo({ tipo: "formulario", producto: c })}>
                    Editar
                  </Boton>
                  {c.activo ? (
                    <Boton variante="secundario" className="h-9 px-3.5" onClick={() => setDialogo({ tipo: "desactivar", producto: c })}>
                      Desactivar
                    </Boton>
                  ) : (
                    <Boton variante="secundario" className="h-9 px-3.5" onClick={() => setDialogo({ tipo: "reactivar", producto: c })}>
                      Reactivar
                    </Boton>
                  )}
                  <Boton
                    variante="secundario"
                    className="h-9 px-3.5 !text-error"
                    onClick={() => setDialogo({ tipo: c.uso ? "no-eliminable" : "eliminar", producto: c })}
                  >
                    Eliminar
                  </Boton>
                </div>
              ),
          },
        ]}
      />

      <Modal abierto={dialogo?.tipo === "formulario"} titulo={formulario ? "Editar producto" : "Nuevo producto"} onCerrar={cerrar}>
        {dialogo?.tipo === "formulario" ? (
          <FormularioProducto
            producto={
              formulario
                ? { id: formulario.id, descripcion: formulario.descripcion, unidad: formulario.unidad, precioBase: formulario.precioBase }
                : { descripcion: "", unidad: "", precioBase: "" }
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
        titulo={dialogo?.tipo === "desactivar" ? `¿Desactivar “${dialogo.producto.descripcion}”?` : ""}
        textoConfirmar="Desactivar producto"
        pendiente={pendiente}
        error={errorConfirmar}
        onCancelar={cerrar}
        onConfirmar={() => dialogo?.tipo === "desactivar" && cambiar(dialogo.producto, false)}
      >
        <p>
          Ya no aparecerá al armar cotizaciones nuevas. Las cotizaciones anteriores se conservan y puedes reactivarlo cuando quieras.
        </p>
      </ConfirmarAccion>

      <ConfirmarAccion
        abierto={dialogo?.tipo === "reactivar"}
        titulo={dialogo?.tipo === "reactivar" ? `¿Reactivar “${dialogo.producto.descripcion}”?` : ""}
        textoConfirmar="Reactivar producto"
        tono="primario"
        pendiente={pendiente}
        error={errorConfirmar}
        onCancelar={cerrar}
        onConfirmar={() => dialogo?.tipo === "reactivar" && cambiar(dialogo.producto, true)}
      >
        <p>Volverá a aparecer para movimientos nuevos. Su historial no cambia.</p>
      </ConfirmarAccion>

      <ConfirmarAccion
        abierto={dialogo?.tipo === "eliminar"}
        titulo={dialogo?.tipo === "eliminar" ? `¿Eliminar “${dialogo.producto.descripcion}”?` : ""}
        textoConfirmar="Eliminar producto"
        pendiente={pendiente}
        error={errorConfirmar}
        onCancelar={cerrar}
        onConfirmar={() => dialogo?.tipo === "eliminar" && borrar(dialogo.producto)}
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
          dialogo?.tipo === "no-eliminable" && dialogo.producto.activo
            ? { texto: "Desactivar producto", onClick: () => setDialogo({ tipo: "desactivar", producto: dialogo.producto }) }
            : undefined
        }
      >
        {dialogo?.tipo === "no-eliminable" ? (
          <p>
            “{dialogo.producto.descripcion}” ya se usó ({dialogo.producto.uso}). Si lo eliminas, ese historial quedaría sin
            producto.{" "}
            {dialogo.producto.activo
              ? "Lo que sí puedes hacer es desactivarlo: ya no aparecerá al armar cotizaciones nuevas y podrás reactivarlo."
              : "Ya está desactivado, y puedes reactivarlo cuando quieras."}
          </p>
        ) : null}
      </NoSePuedeEliminar>
    </div>
  );
}
