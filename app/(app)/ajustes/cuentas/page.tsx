import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { Tarjeta } from "@/components/ui/tarjeta";
import { db } from "@/lib/db";
import { describirUsoCuenta, listarCuentas } from "@/lib/ajustes/cuentas";
import { hoyEnLima } from "@/lib/instalacion";
import { aFechaIso } from "@/lib/fechas";
import { exigirSesion } from "@/lib/sesion";
import { PanelCuentas } from "./panel-cuentas";

export const metadata: Metadata = { title: "Cuentas · Ajustes" };

export default function Cuentas() {
  return (
    <Suspense fallback={<Tarjeta className="h-64" />}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  const usuario = await exigirSesion();
  const cuentas = await listarCuentas(db);
  await io();
  const hoy = aFechaIso(hoyEnLima(new Date()));

  return (
    <PanelCuentas
      soloLectura={usuario.rol !== "admin"}
      hoy={hoy}
      cuentas={cuentas.map((c) => ({
        id: c.id,
        nombre: c.nombre,
        tipo: c.tipo,
        saldoInicial: c.saldoInicial.toFixed(2),
        fechaSaldoInicial: aFechaIso(c.fechaSaldoInicial),
        activa: c.activa,
        uso: describirUsoCuenta(c._count),
      }))}
    />
  );
}
