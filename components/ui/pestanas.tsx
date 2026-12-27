"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type Pestana = { href: string; etiqueta: string };

// En el celular las pestañas se desplazan hacia el costado.
export function Pestanas({ items, etiqueta }: { items: readonly Pestana[]; etiqueta: string }) {
  const ruta = usePathname();
  return (
    <nav aria-label={etiqueta} className="-mx-1 overflow-x-auto px-1">
      <ul className="flex min-w-max gap-1 border-b border-borde">
        {items.map((item) => {
          const activa = ruta === item.href || ruta.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={activa ? "page" : undefined}
                className={`-mb-px block border-b-2 px-3.5 py-2.5 text-sm whitespace-nowrap focus-visible:outline-2 focus-visible:outline-primario ${
                  activa
                    ? "border-primario font-bold text-primario"
                    : "border-transparent font-medium text-texto-suave hover:text-texto"
                }`}
              >
                {item.etiqueta}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
