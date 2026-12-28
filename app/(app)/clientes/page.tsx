import type { Metadata } from "next";
import { Suspense } from "react";
import { EncabezadoPagina } from "@/components/ui/encabezado-pagina";
import { Tarjeta } from "@/components/ui/tarjeta";
import { db } from "@/lib/db";
import { describirUsoCliente, listarClientes } from "@/lib/clientes/clientes";
import { exigirSesion } from "@/lib/sesion";
import { PanelClientes } from "./panel-clientes";

export const metadata: Metadata = { title: "Clientes" };

export default function Pagina() {
  return (
    <>
      <EncabezadoPagina titulo="Clientes" />
      <Suspense fallback={<Tarjeta className="h-64" />}>
        <Contenido />
      </Suspense>
    </>
  );
}

async function Contenido() {
  const usuario = await exigirSesion();
  const clientes = await listarClientes(db);

  return (
    <PanelClientes
      soloLectura={usuario.rol !== "admin"}
      clientes={clientes.map((c) => ({
        id: c.id,
        tipoDoc: c.tipoDoc,
        numeroDoc: c.numeroDoc,
        nombre: c.nombre,
        contacto: c.contacto,
        telefono: c.telefono,
        email: c.email,
        estadoSunat: c.estadoSunat,
        condicionSunat: c.condicionSunat,
        activo: c.activo,
        direcciones: c.direcciones.map((d) => ({ id: d.id, direccion: d.direccion, tipo: d.tipo, principal: d.principal })),
        uso: describirUsoCliente(),
      }))}
    />
  );
}
