"use client";

import { useState, useTransition } from "react";
import { useAviso } from "@/components/ui/aviso";
import { Boton } from "@/components/ui/boton";
import { ChipEstado } from "@/components/ui/chip-estado";
import { ConfirmarAccion } from "@/components/ui/confirmar-accion";
import { Interruptor } from "@/components/ui/interruptor";
import { Modal } from "@/components/ui/modal";
import { NoSePuedeEliminar } from "@/components/ui/no-se-puede-eliminar";
import { Tabla } from "@/components/ui/tabla";
import { cambiarEstado, eliminar } from "./acciones";
import { FormularioCategoria } from "./formulario-categoria";

export type CategoriaFila = {
  id: number;
  nombre: string;
  tipo: "gasto" | "ingreso";
  activa: boolean;
  // Dónde se usó ("2 gastos fijos"); null si nunca se usó y se puede eliminar.
  uso: string | null;
};

type Dialogo =
  | { tipo: "formulario"; categoria: CategoriaFila | null }
  | { tipo: "desactivar" | "reactivar" | "eliminar" | "no-eliminable"; categoria: CategoriaFila }
  | null;

export function PanelCategorias({
  categorias,
  soloLectura,
}: {
  categorias: CategoriaFila[];
  soloLectura: boolean;
}) {
  const avisar = useAviso();
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const [verInactivas, setVerInactivas] = useState(false);
  const [errorConfirmar, setErrorConfirmar] = useState<string>();
  const [pendiente, iniciar] = useTransition();

  const inactivas = categorias.filter((c) => !c.activa).length;
  const visibles = categorias.filter((c) => c.activa || verInactivas);
  const cerrar = () => {
    setDialogo(null);
    setErrorConfirmar(undefined);
  };

  const borrar = (categoria: CategoriaFila) =>
    iniciar(async () => {
      const r = await eliminar(categoria.id);
      if (r.error) {
        setErrorConfirmar(r.error);
        return;
      }
      cerrar();
      avisar(r.ok ?? "Listo.");
    });

  const cambiar = (categoria: CategoriaFila, activa: boolean) =>
    iniciar(async () => {
      const r = await cambiarEstado(categoria.id, activa);
      if (r.error) {
        setErrorConfirmar(r.error);
        return;
      }
      cerrar();
      avisar(r.ok ?? "Listo.");
    });

  const formulario = dialogo?.tipo === "formulario" ? dialogo.categoria : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Interruptor etiqueta={`Mostrar inactivas${inactivas ? ` (${inactivas})` : ""}`} activado={verInactivas} onCambio={setVerInactivas} />
        {soloLectura ? null : <Boton onClick={() => setDialogo({ tipo: "formulario", categoria: null })}>+ Nueva categoría</Boton>}
      </div>

      <Tabla
        claveFila={(c) => c.id}
        filas={visibles}
        vacio="Todavía no tienes categorías."
        claseFila={(c) => (c.activa ? "" : "bg-fondo text-texto-suave")}
        columnas={[
          { clave: "nombre", titulo: "Categoría", celda: (c) => <span className="font-semibold">{c.nombre}</span> },
          { clave: "tipo", titulo: "Tipo", celda: (c) => <ChipEstado>{c.tipo === "gasto" ? "Gasto" : "Ingreso"}</ChipEstado> },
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
                  <Boton variante="secundario" className="h-9 px-3.5" onClick={() => setDialogo({ tipo: "formulario", categoria: c })}>
                    Editar
                  </Boton>
                  {c.activa ? (
                    <Boton variante="secundario" className="h-9 px-3.5" onClick={() => setDialogo({ tipo: "desactivar", categoria: c })}>
                      Desactivar
                    </Boton>
                  ) : (
                    <Boton variante="secundario" className="h-9 px-3.5" onClick={() => setDialogo({ tipo: "reactivar", categoria: c })}>
                      Reactivar
                    </Boton>
                  )}
                  <Boton
                    variante="secundario"
                    className="h-9 px-3.5 !text-error"
                    onClick={() => setDialogo({ tipo: c.uso ? "no-eliminable" : "eliminar", categoria: c })}
                  >
                    Eliminar
                  </Boton>
                </div>
              ),
          },
        ]}
      />

      <Modal abierto={dialogo?.tipo === "formulario"} titulo={formulario ? "Editar categoría" : "Nueva categoría"} onCerrar={cerrar}>
        {dialogo?.tipo === "formulario" ? (
          <FormularioCategoria
            categoria={
              formulario
                ? { id: formulario.id, nombre: formulario.nombre, tipo: formulario.tipo }
                : { nombre: "", tipo: "gasto" }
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
        titulo={dialogo?.tipo === "desactivar" ? `¿Desactivar “${dialogo.categoria.nombre}”?` : ""}
        textoConfirmar="Desactivar categoría"
        pendiente={pendiente}
        error={errorConfirmar}
        onCancelar={cerrar}
        onConfirmar={() => dialogo?.tipo === "desactivar" && cambiar(dialogo.categoria, false)}
      >
        <p>
          Ya no aparecerá para movimientos nuevos. Su historial se conserva y puedes reactivarla cuando quieras.
        </p>
      </ConfirmarAccion>

      <ConfirmarAccion
        abierto={dialogo?.tipo === "reactivar"}
        titulo={dialogo?.tipo === "reactivar" ? `¿Reactivar “${dialogo.categoria.nombre}”?` : ""}
        textoConfirmar="Reactivar categoría"
        tono="primario"
        pendiente={pendiente}
        error={errorConfirmar}
        onCancelar={cerrar}
        onConfirmar={() => dialogo?.tipo === "reactivar" && cambiar(dialogo.categoria, true)}
      >
        <p>Volverá a aparecer para movimientos nuevos. Su historial no cambia.</p>
      </ConfirmarAccion>

      <ConfirmarAccion
        abierto={dialogo?.tipo === "eliminar"}
        titulo={dialogo?.tipo === "eliminar" ? `¿Eliminar “${dialogo.categoria.nombre}”?` : ""}
        textoConfirmar="Eliminar categoría"
        pendiente={pendiente}
        error={errorConfirmar}
        onCancelar={cerrar}
        onConfirmar={() => dialogo?.tipo === "eliminar" && borrar(dialogo.categoria)}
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
          dialogo?.tipo === "no-eliminable" && dialogo.categoria.activa
            ? { texto: "Desactivar categoría", onClick: () => setDialogo({ tipo: "desactivar", categoria: dialogo.categoria }) }
            : undefined
        }
      >
        {dialogo?.tipo === "no-eliminable" ? (
          <p>
            “{dialogo.categoria.nombre}” ya se usó ({dialogo.categoria.uso}). Si la eliminas, ese historial quedaría sin
            categoría.{" "}
            {dialogo.categoria.activa
              ? "Lo que sí puedes hacer es desactivarla: ya no aparecerá para movimientos nuevos y podrás reactivarla."
              : "Ya está desactivada, y puedes reactivarla cuando quieras."}
          </p>
        ) : null}
      </NoSePuedeEliminar>
    </div>
  );
}
