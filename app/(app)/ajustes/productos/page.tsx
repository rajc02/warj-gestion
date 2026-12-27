import type { Metadata } from "next";
import { Suspense } from "react";
import { Tarjeta } from "@/components/ui/tarjeta";
import { db } from "@/lib/db";
import { describirUsoProducto, listarProductos } from "@/lib/ajustes/productos";
import { exigirSesion } from "@/lib/sesion";
import { PanelProductos } from "./panel-productos";

export const metadata: Metadata = { title: "Productos · Ajustes" };

export default function Productos() {
  return (
    <Suspense fallback={<Tarjeta className="h-64" />}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  const usuario = await exigirSesion();
  const productos = await listarProductos(db);

  return (
    <PanelProductos
      soloLectura={usuario.rol !== "admin"}
      productos={productos.map((p) => ({
        id: p.id,
        descripcion: p.descripcion,
        unidad: p.unidad,
        precioBase: p.precioBase.toFixed(2),
        activo: p.activo,
        uso: describirUsoProducto(),
      }))}
    />
  );
}
