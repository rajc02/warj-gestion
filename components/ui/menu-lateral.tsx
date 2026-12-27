"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ITEMS_MENU, ITEM_AJUSTES, rutaActiva, type ItemMenu } from "@/lib/navegacion";
import { Icono } from "./iconos";
import { Logo } from "./logo";

function Enlace({ item, alElegir }: { item: ItemMenu; alElegir: () => void }) {
  const activo = rutaActiva(usePathname(), item.href);
  return (
    <Link
      href={item.href}
      onClick={alElegir}
      aria-current={activo ? "page" : undefined}
      className={`flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[14.5px] focus-visible:outline-2 focus-visible:outline-primario ${
        activo
          ? "bg-primario-suave font-bold text-primario"
          : "font-medium text-[#3f4652] hover:bg-fondo hover:text-texto"
      }`}
    >
      <Icono nombre={item.icono} />
      {item.etiqueta}
    </Link>
  );
}

// `pie` llega ya armado desde el servidor (usuario y cerrar sesión).
export function MenuLateral({ pie }: { pie: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const cerrar = () => setAbierto(false);
  const botonAbrir = useRef<HTMLButtonElement>(null);
  const botonCerrar = useRef<HTMLButtonElement>(null);

  // En el celular: al abrir, el foco pasa al menú; Escape lo cierra y el foco
  // vuelve al botón que lo abrió, para quien navega con teclado.
  useEffect(() => {
    if (!abierto) return;
    const opener = botonAbrir.current;
    botonCerrar.current?.focus();
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    document.addEventListener("keydown", alTeclear);
    return () => {
      document.removeEventListener("keydown", alTeclear);
      opener?.focus();
    };
  }, [abierto]);

  return (
    <>
      {/* Celular: barra superior con botón de menú */}
      <header className="flex h-14 items-center justify-between border-b border-borde bg-tarjeta px-4 md:hidden">
        <Logo />
        <button
          ref={botonAbrir}
          type="button"
          onClick={() => setAbierto(true)}
          aria-label="Abrir menú"
          aria-expanded={abierto}
          aria-controls="menu-lateral"
          className="flex size-11 items-center justify-center rounded-xl text-texto hover:bg-fondo focus-visible:outline-2 focus-visible:outline-primario"
        >
          <Icono nombre="menu" />
        </button>
      </header>

      {abierto ? (
        <div
          onClick={cerrar}
          aria-hidden="true"
          className="fixed inset-0 z-20 bg-texto/30 md:hidden"
        />
      ) : null}

      <aside
        id="menu-lateral"
        className={`${abierto ? "flex" : "hidden"} fixed inset-y-0 left-0 z-30 w-60 flex-col gap-1 overflow-y-auto border-r border-borde bg-tarjeta px-3.5 py-5 md:sticky md:top-0 md:z-auto md:flex md:h-screen md:shrink-0`}
      >
        <div className="flex items-center justify-between px-2 pb-5">
          <Logo />
          <button
            ref={botonCerrar}
            type="button"
            onClick={cerrar}
            aria-label="Cerrar menú"
            className="flex size-9 items-center justify-center rounded-lg text-texto-suave hover:bg-fondo md:hidden"
          >
            <Icono nombre="cerrar" tamano={18} />
          </button>
        </div>

        <nav aria-label="Principal" className="flex flex-col gap-1">
          {ITEMS_MENU.map((item) => (
            <Enlace key={item.href} item={item} alElegir={cerrar} />
          ))}
        </nav>

        <div className="flex-1" />
        <Enlace item={ITEM_AJUSTES} alElegir={cerrar} />
        <div className="mt-2 border-t border-borde pt-3">{pie}</div>
      </aside>
    </>
  );
}
