"use client";

import { useActionState, useRef, useState } from "react";
import { AvisoForm } from "@/components/ui/aviso-form";
import { Boton } from "@/components/ui/boton";
import type { EstadoForm } from "@/lib/ajustes/comun";
import { quitarImagen, subirImagen } from "./acciones";

const MAX_BYTES = 1024 * 1024;

export function PanelImagen({
  tipo,
  titulo,
  ayuda,
  version,
  soloLectura,
}: {
  tipo: "logo" | "firma";
  titulo: string;
  ayuda: string;
  // Fecha del último cambio; si es null no hay imagen. Cambia la dirección de la
  // imagen para que el navegador no muestre la anterior.
  version: number | null;
  soloLectura: boolean;
}) {
  const [subida, subir, subiendo] = useActionState<EstadoForm, FormData>(subirImagen, {});
  const [quitada, quitar, quitando] = useActionState<EstadoForm, FormData>(quitarImagen, {});
  const [errorLocal, setErrorLocal] = useState<string>();
  const formulario = useRef<HTMLFormElement>(null);
  const aviso = errorLocal ? { error: errorLocal } : quitada.ok || quitada.error ? quitada : subida;

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h3 className="text-base font-bold">{titulo}</h3>
        <p className="text-[13px] text-texto-suave">{ayuda}</p>
      </div>

      <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-borde bg-fondo p-3">
        {version ? (
          // Es una imagen privada y dinámica: next/image no aporta nada aquí.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/ajustes/empresa/imagen/${tipo}?v=${version}`}
            alt={titulo}
            className="max-h-full max-w-full object-contain"
          />
        ) : (
          <span className="text-sm text-texto-suave">Todavía no subes uno.</span>
        )}
      </div>

      <AvisoForm ok={aviso.ok} error={aviso.error} />

      {soloLectura ? null : (
        <div className="flex flex-wrap items-center gap-2.5">
          <form ref={formulario} action={subir}>
            <input type="hidden" name="tipo" value={tipo} />
            <label className="inline-flex h-11 cursor-pointer items-center rounded-xl border border-borde bg-tarjeta px-5 text-sm font-bold hover:bg-fondo has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primario has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60">
              {subiendo ? "Subiendo…" : version ? "Reemplazar" : "Subir imagen"}
              <input
                type="file"
                name="archivo"
                accept="image/png,image/jpeg"
                disabled={subiendo}
                className="sr-only"
                onChange={(e) => {
                  const archivo = e.currentTarget.files?.[0];
                  if (!archivo) return;
                  // Se avisa antes de enviar; el servidor vuelve a comprobarlo.
                  if (archivo.size > MAX_BYTES) {
                    setErrorLocal("La imagen pesa más de 1 MB.");
                    e.currentTarget.value = "";
                    return;
                  }
                  setErrorLocal(undefined);
                  formulario.current?.requestSubmit();
                }}
              />
            </label>
          </form>
          {version ? (
            <form action={quitar}>
              <input type="hidden" name="tipo" value={tipo} />
              <Boton type="submit" variante="secundario" disabled={quitando}>
                Quitar
              </Boton>
            </form>
          ) : null}
        </div>
      )}
    </div>
  );
}
