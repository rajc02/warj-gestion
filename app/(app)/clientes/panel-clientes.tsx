"use client";

import { useState, useTransition } from "react";
import { useAviso } from "@/components/ui/aviso";
import { Boton } from "@/components/ui/boton";
import { ChipEstado } from "@/components/ui/chip-estado";
import { ConfirmarAccion } from "@/components/ui/confirmar-accion";
import { Icono } from "@/components/ui/iconos";
import { Interruptor } from "@/components/ui/interruptor";
import { Modal } from "@/components/ui/modal";
import { NoSePuedeEliminar } from "@/components/ui/no-se-puede-eliminar";
import { ETIQUETA_DOC, leerDocumento } from "@/lib/clientes/documento";
import { filtrarClientes } from "@/lib/clientes/filtrar";
import { cambiarEstado, eliminar, marcarPrincipalAccion, quitarDireccionAccion } from "./acciones";
import { Avatar, FichaCliente, type AccionFicha } from "./ficha-cliente";
import { FormularioCliente } from "./formulario-cliente";
import { FormularioDireccion } from "./formulario-direccion";
import { NuevoCliente } from "./nuevo-cliente";
import type { ClienteFila } from "./tipos";

type Dialogo =
  | { tipo: "nuevo"; documento: string }
  | { tipo: "editar" | "desactivar" | "reactivar" | "eliminar" | "no-eliminable" }
  | { tipo: "direccion"; direccion: ClienteFila["direcciones"][number] | null }
  | { tipo: "quitar-direccion" | "principal"; direccion: ClienteFila["direcciones"][number] }
  | null;

export function PanelClientes({ clientes, soloLectura }: { clientes: ClienteFila[]; soloLectura: boolean }) {
  const avisar = useAviso();
  const [busqueda, setBusqueda] = useState("");
  const [verInactivos, setVerInactivos] = useState(false);
  const [elegido, setElegido] = useState<number | null>(null);
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const [errorConfirmar, setErrorConfirmar] = useState<string>();
  const [pendiente, iniciar] = useTransition();

  const activos = clientes.filter((c) => c.activo).length;
  const inactivos = clientes.length - activos;
  const visibles = filtrarClientes(clientes, busqueda, verInactivos);
  // Sin elegir nada (o si lo elegido ya no se ve), se muestra el primero de la lista.
  const actual = visibles.find((c) => c.id === elegido) ?? visibles[0] ?? null;

  // Lo escrito en la búsqueda es un documento válido que no está en la cartera.
  const documento = leerDocumento(busqueda);
  const existente = documento.ok ? clientes.find((c) => c.numeroDoc === documento.numero) : undefined;
  const ofrecerCrear = documento.ok && !existente && !soloLectura;
  const inactivoOculto = existente && !existente.activo && !verInactivos ? existente : undefined;

  const cerrar = () => {
    setDialogo(null);
    setErrorConfirmar(undefined);
  };
  const terminar = (mensaje: string) => {
    cerrar();
    avisar(mensaje);
  };

  const ejecutar = (accion: () => Promise<{ ok?: string; error?: string }>) =>
    iniciar(async () => {
      const r = await accion();
      if (r.error) return setErrorConfirmar(r.error);
      terminar(r.ok ?? "Listo.");
    });

  function alAccion(a: AccionFicha) {
    setDialogo(a.tipo === "eliminar" && actual?.uso ? { tipo: "no-eliminable" } : a);
  }

  const direccionDe = dialogo && "direccion" in dialogo ? dialogo.direccion : null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-texto-suave">
          {activos} {activos === 1 ? "cliente" : "clientes"}
          {inactivos ? ` · ${inactivos} ${inactivos === 1 ? "inactivo" : "inactivos"}` : ""}
        </p>
        {soloLectura ? null : <Boton onClick={() => setDialogo({ tipo: "nuevo", documento: "" })}>+ Nuevo cliente</Boton>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex h-11 w-full items-center gap-2 rounded-xl border border-borde bg-tarjeta px-3.5 text-sm text-texto-suave md:w-96">
          <Icono nombre="buscar" tamano={18} />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar cliente por nombre o documento"
            placeholder="Buscar por nombre, RUC o DNI"
            className="w-full bg-transparent text-texto outline-none placeholder:text-texto-suave"
          />
        </label>
        {inactivos ? <Interruptor etiqueta={`Mostrar inactivos (${inactivos})`} activado={verInactivos} onCambio={setVerInactivos} /> : null}
      </div>

      {ofrecerCrear && documento.ok ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primario/30 bg-primario-suave px-4 py-3 text-sm">
          <span>
            No hay un cliente con {ETIQUETA_DOC[documento.tipo]} <b>{documento.numero}</b>.
          </span>
          <Boton className="h-9 px-4" onClick={() => setDialogo({ tipo: "nuevo", documento: documento.numero })}>
            Crear cliente con este documento
          </Boton>
        </div>
      ) : null}
      {inactivoOculto ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-aviso-fondo px-4 py-3 text-sm text-aviso">
          <span>
            Ese documento es de un cliente inactivo: <b>{inactivoOculto.nombre}</b>.
          </span>
          <Boton
            variante="secundario"
            className="h-9 px-4"
            onClick={() => {
              setVerInactivos(true);
              setElegido(inactivoOculto.id);
            }}
          >
            Ver cliente
          </Boton>
        </div>
      ) : null}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-label="Lista de clientes" className="flex flex-col gap-2.5">
          {clientes.length === 0 ? (
            <p className="rounded-2xl border border-borde bg-tarjeta p-6 text-sm text-texto-suave">
              Todavía no tienes clientes. {soloLectura ? "" : "Crea el primero con “+ Nuevo cliente”."}
            </p>
          ) : visibles.length === 0 ? (
            <p className="rounded-2xl border border-borde bg-tarjeta p-6 text-sm text-texto-suave">No hay clientes que coincidan con tu búsqueda.</p>
          ) : (
            visibles.map((c) => {
              const seleccionado = c.id === actual?.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setElegido(c.id)}
                  aria-pressed={seleccionado}
                  className={`flex w-full items-center gap-3.5 rounded-[14px] border-2 px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primario ${
                    seleccionado ? "border-primario bg-tarjeta shadow-[0_6px_18px_rgba(46,91,219,.12)]" : "border-borde bg-tarjeta hover:bg-[#F8F9FB]"
                  } ${c.activo ? "" : "text-texto-suave"}`}
                >
                  <Avatar cliente={c} tamano="lista" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold">{c.nombre}</span>
                    <span className="text-[12.5px] text-texto-suave">
                      {ETIQUETA_DOC[c.tipoDoc]} {c.numeroDoc}
                    </span>
                  </span>
                  {c.activo ? null : <ChipEstado>Inactivo</ChipEstado>}
                </button>
              );
            })
          )}
        </section>

        {actual ? (
          <FichaCliente cliente={actual} soloLectura={soloLectura} onAccion={alAccion} />
        ) : clientes.length > 0 ? (
          <aside className="rounded-2xl border border-borde bg-tarjeta p-6 text-sm text-texto-suave">Elige un cliente para ver su ficha.</aside>
        ) : null}
      </div>

      <Modal abierto={dialogo?.tipo === "nuevo"} titulo="Nuevo cliente" onCerrar={cerrar}>
        {dialogo?.tipo === "nuevo" ? (
          <NuevoCliente
            documentoInicial={dialogo.documento}
            onCancelar={cerrar}
            onGuardado={(mensaje, id) => {
              if (id) {
                setElegido(id);
                setBusqueda("");
              }
              terminar(mensaje);
            }}
            onExistente={(id, activo) => {
              setElegido(id);
              setBusqueda("");
              if (!activo) setVerInactivos(true);
              terminar(activo ? "Ese cliente ya existe: abrimos su ficha." : "Ese cliente ya existe y está inactivo: abrimos su ficha.");
            }}
          />
        ) : null}
      </Modal>

      <Modal abierto={dialogo?.tipo === "editar"} titulo="Editar datos del cliente" onCerrar={cerrar}>
        {dialogo?.tipo === "editar" && actual ? (
          <FormularioCliente
            entrada={{
              modo: "editar",
              id: actual.id,
              documento: { tipo: actual.tipoDoc, numero: actual.numeroDoc },
              datos: { nombre: actual.nombre, contacto: actual.contacto, telefono: actual.telefono, email: actual.email },
            }}
            onGuardado={(mensaje) => terminar(mensaje)}
            onSinCambios={() => terminar("No hiciste cambios.")}
            onCancelar={cerrar}
          />
        ) : null}
      </Modal>

      <Modal abierto={dialogo?.tipo === "direccion"} titulo={direccionDe ? "Editar dirección" : "Nueva dirección"} onCerrar={cerrar}>
        {dialogo?.tipo === "direccion" && actual ? (
          <FormularioDireccion
            clienteId={actual.id}
            tipoDoc={actual.tipoDoc}
            direccion={dialogo.direccion}
            direcciones={actual.direcciones}
            onGuardada={terminar}
            onSinCambios={() => terminar("No hiciste cambios.")}
            onCancelar={cerrar}
          />
        ) : null}
      </Modal>

      <ConfirmarAccion
        abierto={dialogo?.tipo === "desactivar"}
        titulo={actual ? `¿Desactivar a “${actual.nombre}”?` : ""}
        textoConfirmar="Desactivar cliente"
        pendiente={pendiente}
        error={errorConfirmar}
        onCancelar={cerrar}
        onConfirmar={() => actual && ejecutar(() => cambiarEstado(actual.id, false))}
      >
        <p>Ya no aparecerá al armar cotizaciones nuevas. Su historial se conserva y puedes reactivarlo cuando quieras.</p>
      </ConfirmarAccion>

      <ConfirmarAccion
        abierto={dialogo?.tipo === "reactivar"}
        titulo={actual ? `¿Reactivar a “${actual.nombre}”?` : ""}
        textoConfirmar="Reactivar cliente"
        tono="primario"
        pendiente={pendiente}
        error={errorConfirmar}
        onCancelar={cerrar}
        onConfirmar={() => actual && ejecutar(() => cambiarEstado(actual.id, true))}
      >
        <p>Volverá a aparecer al armar cotizaciones nuevas. Su historial no cambia.</p>
      </ConfirmarAccion>

      <ConfirmarAccion
        abierto={dialogo?.tipo === "eliminar"}
        titulo={actual ? `¿Eliminar a “${actual.nombre}”?` : ""}
        textoConfirmar="Eliminar cliente"
        pendiente={pendiente}
        error={errorConfirmar}
        onCancelar={cerrar}
        onConfirmar={() => actual && ejecutar(() => eliminar(actual.id))}
      >
        <p>Se borrará para siempre, con sus direcciones. Como nunca se usó, no se pierde ningún historial, pero no se puede deshacer.</p>
      </ConfirmarAccion>

      <NoSePuedeEliminar
        abierto={dialogo?.tipo === "no-eliminable"}
        titulo="No se puede eliminar"
        onCerrar={cerrar}
        alternativa={actual?.activo ? { texto: "Desactivar cliente", onClick: () => setDialogo({ tipo: "desactivar" }) } : undefined}
      >
        {actual ? (
          <p>
            “{actual.nombre}” ya se usó ({actual.uso}). Si lo eliminas, ese historial quedaría sin cliente.{" "}
            {actual.activo
              ? "Lo que sí puedes hacer es desactivarlo: ya no aparecerá al armar cotizaciones nuevas y podrás reactivarlo."
              : "Ya está desactivado, y puedes reactivarlo cuando quieras."}
          </p>
        ) : null}
      </NoSePuedeEliminar>

      <ConfirmarAccion
        abierto={dialogo?.tipo === "quitar-direccion"}
        titulo="¿Quitar esta dirección?"
        textoConfirmar="Quitar dirección"
        pendiente={pendiente}
        error={errorConfirmar}
        onCancelar={cerrar}
        onConfirmar={() => actual && dialogo?.tipo === "quitar-direccion" && ejecutar(() => quitarDireccionAccion(actual.id, dialogo.direccion.id))}
      >
        <p>
          {direccionDe ? `“${direccionDe.direccion}” ` : ""}
          se quitará de la ficha del cliente. Si era la principal, pasará a serlo la fiscal o, si no hay, la más antigua.
        </p>
      </ConfirmarAccion>

      <ConfirmarAccion
        abierto={dialogo?.tipo === "principal"}
        titulo="¿Usar como dirección principal?"
        textoConfirmar="Hacer principal"
        tono="primario"
        pendiente={pendiente}
        error={errorConfirmar}
        onCancelar={cerrar}
        onConfirmar={() => actual && dialogo?.tipo === "principal" && ejecutar(() => marcarPrincipalAccion(actual.id, dialogo.direccion.id))}
      >
        <p>{direccionDe ? `“${direccionDe.direccion}” ` : ""}será la dirección principal de este cliente. La anterior sigue guardada.</p>
      </ConfirmarAccion>
    </div>
  );
}
