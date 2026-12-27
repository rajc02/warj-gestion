import type { NombreIcono } from "@/lib/navegacion";

// Trazos del diseño aprobado (viewBox 24, línea de 2 px).
const TRAZOS: Record<NombreIcono | "buscar" | "menu" | "cerrar" | "izquierda" | "derecha" | "abajo" | "check" | "calendario", string[]> = {
  inicio: ["M3 11l9-7 9 7", "M5 10v10h14V10"],
  cotizaciones: ["M14 3H6v18h12V7z", "M14 3v4h4M9 13h6M9 17h6"],
  proyectos: ["M3 7h7l2 2h9v10H3z"],
  registro: ["M4 4h16v16H4z", "M4 9h16M9 4v16"],
  clientes: ["M9 12a4 4 0 100-8 4 4 0 000 8z", "M2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 010 8M22 21c0-3-1.5-5-4-5.7"],
  ajustes: [
    "M12 15a3 3 0 100-6 3 3 0 000 6z",
    "M19 12a7 7 0 00-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 00-2-1.2L14 3h-4l-.5 2.6a7 7 0 00-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 005 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 002 1.2L10 21h4l.5-2.6a7 7 0 002-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z",
  ],
  buscar: ["M11 18a7 7 0 100-14 7 7 0 000 14z", "M20 20l-3.5-3.5"],
  menu: ["M4 6h16M4 12h16M4 18h16"],
  cerrar: ["M6 6l12 12M18 6L6 18"],
  izquierda: ["M15 6l-6 6 6 6"],
  derecha: ["M9 6l6 6-6 6"],
  abajo: ["M6 9l6 6 6-6"],
  check: ["M5 12.5l4.5 4.5L19 7.5"],
  calendario: ["M4 6h16v14H4z", "M4 10h16M8 3v4M16 3v4"],
};

export type IconoNombre = keyof typeof TRAZOS;

export function Icono({ nombre, tamano = 20 }: { nombre: IconoNombre; tamano?: number }) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {TRAZOS[nombre].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
