import type { ReactNode } from "react";

export type Columna<T> = {
  clave: string;
  titulo: string;
  alinear?: "izquierda" | "derecha";
  celda: (fila: T) => ReactNode;
};

export function Tabla<T>({
  columnas,
  filas,
  claveFila,
  vacio = "No hay nada para mostrar.",
  claseFila,
}: {
  columnas: readonly Columna<T>[];
  filas: readonly T[];
  claveFila: (fila: T) => string | number;
  vacio?: string;
  claseFila?: (fila: T) => string;
}) {
  return (
    // En el celular la tabla se desplaza hacia el costado en vez de romper el diseño.
    <div className="overflow-x-auto rounded-2xl border border-borde bg-tarjeta">
      <table className="w-full border-collapse text-sm tabular-nums">
        <thead>
          <tr className="border-b border-borde text-left text-[13px] text-texto-suave">
            {columnas.map((c) => (
              <th
                key={c.clave}
                scope="col"
                className={`px-4 py-3 font-semibold whitespace-nowrap ${
                  c.alinear === "derecha" ? "text-right" : "text-left"
                }`}
              >
                {c.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.length === 0 ? (
            <tr>
              <td colSpan={columnas.length} className="px-4 py-10 text-center text-texto-suave">
                {vacio}
              </td>
            </tr>
          ) : (
            filas.map((fila) => (
              <tr key={claveFila(fila)} className={`border-b border-borde last:border-0 hover:bg-[#f8f9fb] ${claseFila?.(fila) ?? ""}`}>
                {columnas.map((c) => (
                  <td
                    key={c.clave}
                    className={`px-4 py-3 ${c.alinear === "derecha" ? "text-right" : "text-left"}`}
                  >
                    {c.celda(fila)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
