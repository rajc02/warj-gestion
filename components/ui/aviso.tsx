"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";

type Tipo = "ok" | "error";
type Aviso = { id: number; texto: string; tipo: Tipo };
type Avisar = (texto: string, tipo?: Tipo) => void;

const Contexto = createContext<Avisar | null>(null);

const DURACION_MS = 4000;

// Aviso corto que se va solo. La región existe siempre para que los lectores de
// pantalla anuncien los mensajes nuevos.
export function AvisosProvider({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const siguiente = useRef(0);

  const quitar = useCallback((id: number) => setAvisos((a) => a.filter((x) => x.id !== id)), []);
  const avisar = useCallback<Avisar>(
    (texto, tipo = "ok") => {
      const id = siguiente.current++;
      setAvisos((a) => [...a, { id, texto, tipo }]);
      setTimeout(() => quitar(id), DURACION_MS);
    },
    [quitar],
  );
  const valor = useMemo(() => avisar, [avisar]);

  return (
    <Contexto.Provider value={valor}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex max-w-[calc(100%-2rem)] flex-col items-end gap-2"
      >
        {avisos.map((a) => (
          <p
            key={a.id}
            className={`pointer-events-auto rounded-xl px-4 py-3 text-sm font-semibold shadow-lg ${
              a.tipo === "ok" ? "bg-exito text-white" : "bg-error text-white"
            }`}
          >
            {a.texto}
          </p>
        ))}
      </div>
    </Contexto.Provider>
  );
}

export function useAviso(): Avisar {
  const avisar = useContext(Contexto);
  if (!avisar) throw new Error("useAviso se usa dentro de AvisosProvider");
  return avisar;
}
