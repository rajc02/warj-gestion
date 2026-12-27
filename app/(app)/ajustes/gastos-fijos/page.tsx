import type { Metadata } from "next";
import { Suspense } from "react";
import { Tarjeta } from "@/components/ui/tarjeta";
import { db } from "@/lib/db";
import { listarCategorias } from "@/lib/ajustes/categorias";
import { listarCuentas } from "@/lib/ajustes/cuentas";
import { avisosDeGastoFijo, describirUsoGastoFijo, listarGastosFijos } from "@/lib/ajustes/gastos-fijos";
import { exigirSesion } from "@/lib/sesion";
import { PanelGastosFijos } from "./panel-gastos-fijos";

export const metadata: Metadata = { title: "Gastos fijos · Ajustes" };

export default function GastosFijos() {
  return (
    <Suspense fallback={<Tarjeta className="h-64" />}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  const usuario = await exigirSesion();
  const [gastos, categorias, cuentas] = await Promise.all([
    listarGastosFijos(db),
    listarCategorias(db),
    listarCuentas(db),
  ]);

  return (
    <PanelGastosFijos
      soloLectura={usuario.rol !== "admin"}
      // Solo las categorías de gasto se pueden elegir; las inactivas viajan para
      // poder mostrar el nombre de la que ya tenía un gasto fijo.
      categorias={categorias.filter((c) => c.tipo === "gasto").map((c) => ({ id: c.id, nombre: c.nombre, activa: c.activa }))}
      cuentas={cuentas.map((c) => ({ id: c.id, nombre: c.nombre, activa: c.activa }))}
      gastos={gastos.map((g) => ({
        id: g.id,
        detalle: g.detalle,
        categoriaId: g.categoriaId,
        categoria: g.categoria.nombre,
        monto: g.monto.toFixed(2),
        dia: g.dia,
        cuentaId: g.cuentaId,
        cuenta: g.cuenta.nombre,
        conIgv: g.conIgv,
        activo: g.activo,
        avisos: g.activo ? avisosDeGastoFijo(g) : [],
        uso: describirUsoGastoFijo(),
      }))}
    />
  );
}
