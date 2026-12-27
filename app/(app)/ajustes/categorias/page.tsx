import type { Metadata } from "next";
import { Suspense } from "react";
import { Tarjeta } from "@/components/ui/tarjeta";
import { db } from "@/lib/db";
import { describirUsoCategoria, listarCategorias } from "@/lib/ajustes/categorias";
import { exigirSesion } from "@/lib/sesion";
import { PanelCategorias } from "./panel-categorias";

export const metadata: Metadata = { title: "Categorías · Ajustes" };

export default function Categorias() {
  return (
    <Suspense fallback={<Tarjeta className="h-64" />}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  const usuario = await exigirSesion();
  const categorias = await listarCategorias(db);

  return (
    <PanelCategorias
      soloLectura={usuario.rol !== "admin"}
      categorias={categorias.map((c) => ({
        id: c.id,
        nombre: c.nombre,
        tipo: c.tipo,
        activa: c.activa,
        uso: describirUsoCategoria(c._count),
      }))}
    />
  );
}
