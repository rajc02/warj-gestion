import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { Boton } from "@/components/ui/boton";
import { ChipEstado } from "@/components/ui/chip-estado";
import { Tabla } from "@/components/ui/tabla";
import { Tarjeta } from "@/components/ui/tarjeta";
import { db } from "@/lib/db";
import { listarCuentas, obtenerCuenta } from "@/lib/ajustes/cuentas";
import { formatearSoles } from "@/lib/dinero";
import { aFechaIso, formatearFecha } from "@/lib/fechas";
import { exigirSesion } from "@/lib/sesion";
import { alternarCuenta } from "./acciones";
import { FormularioCuenta } from "./formulario-cuenta";

export const metadata: Metadata = { title: "Cuentas · Ajustes" };

export default function Cuentas({ searchParams }: PageProps<"/ajustes/cuentas">) {
  return (
    <Suspense fallback={<Tarjeta className="h-64" />}>
      <Contenido searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenido({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const usuario = await exigirSesion();
  const soloLectura = usuario.rol !== "admin";
  const { editar } = await searchParams;
  const idEditar = typeof editar === "string" && /^\d+$/.test(editar) ? Number(editar) : null;

  await io();
  const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
  const [cuentas, enEdicion] = await Promise.all([
    listarCuentas(db),
    idEditar ? obtenerCuenta(db, idEditar) : null,
  ]);

  return (
    <div className="flex flex-col gap-6">
      {soloLectura ? null : (
        <Tarjeta>
          <h2 className="mb-1 text-lg font-bold">{enEdicion ? `Editar “${enEdicion.nombre}”` : "Nueva cuenta"}</h2>
          <p className="mb-5 text-sm text-texto-suave">
            Una cuenta es un lugar donde tienes plata: un banco o la caja chica.
          </p>
          <FormularioCuenta
            key={enEdicion?.id ?? "nueva"}
            hoy={hoy}
            cuenta={
              enEdicion
                ? {
                    id: enEdicion.id,
                    nombre: enEdicion.nombre,
                    tipo: enEdicion.tipo,
                    saldoInicial: enEdicion.saldoInicial.toFixed(2),
                    fechaSaldoInicial: aFechaIso(enEdicion.fechaSaldoInicial),
                  }
                : { nombre: "", tipo: "banco", saldoInicial: "", fechaSaldoInicial: "" }
            }
          />
        </Tarjeta>
      )}

      <Tabla
        claveFila={(c) => c.id}
        filas={cuentas}
        vacio="Todavía no tienes cuentas."
        columnas={[
          { clave: "nombre", titulo: "Cuenta", celda: (c) => <span className="font-semibold">{c.nombre}</span> },
          { clave: "tipo", titulo: "Tipo", celda: (c) => <ChipEstado>{c.tipo === "banco" ? "Banco" : "Caja"}</ChipEstado> },
          {
            clave: "saldo",
            titulo: "Saldo inicial",
            alinear: "derecha",
            celda: (c) => <span className="whitespace-nowrap">{formatearSoles(c.saldoInicial.toFixed(2))}</span>,
          },
          { clave: "fecha", titulo: "Al", celda: (c) => <span className="whitespace-nowrap">{formatearFecha(c.fechaSaldoInicial)}</span> },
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
                  <Link href={`/ajustes/cuentas?editar=${c.id}`} className="rounded-lg px-2.5 py-1.5 text-sm font-semibold text-primario hover:bg-primario-suave">
                    Editar
                  </Link>
                  <form action={alternarCuenta}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="activa" value={String(!c.activa)} />
                    <Boton type="submit" variante="secundario" className="h-9 px-3.5">
                      {c.activa ? "Desactivar" : "Activar"}
                    </Boton>
                  </form>
                </div>
              ),
          },
        ]}
      />
    </div>
  );
}
