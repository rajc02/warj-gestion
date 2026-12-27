"use client";

import { startTransition, useActionState, useEffect, useEffectEvent, useRef, useState } from "react";
import { useAviso } from "@/components/ui/aviso";
import { Boton } from "@/components/ui/boton";
import { ConfirmarAccion } from "@/components/ui/confirmar-accion";
import { Modal } from "@/components/ui/modal";
import type { EstadoForm } from "@/lib/ajustes/comun";
import { validarImagen } from "@/lib/imagen";
import { quitarImagen, subirImagen } from "./acciones";

type Elegida = { archivo: File; vista: string };

const kb = (bytes: number) => (bytes >= 1024 * 1024 ? "1 MB" : `${Math.max(1, Math.round(bytes / 1024))} KB`);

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
  const avisar = useAviso();
  const [subida, subir, subiendo] = useActionState<EstadoForm, FormData>(subirImagen, {});
  const [quitada, quitar, quitando] = useActionState<EstadoForm, FormData>(quitarImagen, {});
  const [elegida, setElegida] = useState<Elegida | null>(null);
  const [confirmandoQuitar, setConfirmandoQuitar] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);
  const nombre = tipo === "logo" ? "logo" : "firma";
  const el = tipo === "logo" ? "el" : "la";
  const sinNombre = tipo === "logo" ? "sin logo" : "sin firma";

  const alResponder = useEffectEvent((r: EstadoForm, cerrar: () => void) => {
    if (r.ok) {
      cerrar();
      avisar(r.ok);
    } else if (r.error) {
      cerrar();
      avisar(r.error, "error");
    }
  });
  useEffect(() => alResponder(subida, descartar), [subida]);
  useEffect(() => alResponder(quitada, () => setConfirmandoQuitar(false)), [quitada]);

  function descartar() {
    setElegida((actual) => {
      if (actual) URL.revokeObjectURL(actual.vista);
      return null;
    });
  }

  // Se valida antes de mostrar la vista previa, con un mensaje claro.
  async function alElegir(archivo: File | undefined) {
    if (!archivo) return;
    const inicio = new Uint8Array(await archivo.slice(0, 8).arrayBuffer());
    const r = validarImagen(archivo.size, inicio);
    if (!r.ok) {
      avisar(r.mensaje, "error");
      return;
    }
    setElegida({ archivo, vista: URL.createObjectURL(archivo) });
  }

  function confirmarSubida() {
    if (!elegida) return;
    const datos = new FormData();
    datos.set("tipo", tipo);
    datos.set("archivo", elegida.archivo);
    startTransition(() => subir(datos));
  }

  function confirmarQuitar() {
    const datos = new FormData();
    datos.set("tipo", tipo);
    startTransition(() => quitar(datos));
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h3 className="text-base font-bold">{titulo}</h3>
        <p className="text-[13px] text-texto-suave">{ayuda}</p>
      </div>

      <div className="flex h-20 items-center justify-center rounded-xl border border-dashed border-borde bg-fondo p-3">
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

      {soloLectura ? null : (
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={entrada}
            type="file"
            accept="image/png,image/jpeg"
            hidden
            aria-label={`Elegir imagen para el ${nombre}`}
            onChange={(e) => {
              void alElegir(e.currentTarget.files?.[0]);
              // Así se puede volver a elegir el mismo archivo después de cancelar.
              e.currentTarget.value = "";
            }}
          />
          <Boton variante="secundario" className="h-9 px-4" onClick={() => entrada.current?.click()}>
            {version ? "Cambiar" : "Subir imagen"}
          </Boton>
          {version ? (
            <Boton variante="secundario" className="h-9 px-4" onClick={() => setConfirmandoQuitar(true)}>
              Quitar
            </Boton>
          ) : null}
        </div>
      )}

      <Modal abierto={elegida !== null} titulo={`¿Usar esta imagen como ${nombre}?`} onCerrar={subiendo ? () => {} : descartar} ancho="sm">
        {elegida ? (
          <div className="flex flex-col gap-5">
            <div className="flex h-44 items-center justify-center rounded-xl border border-borde bg-fondo p-3">
              {/* Vista previa local del archivo elegido, todavía sin guardar. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={elegida.vista} alt={`Vista previa del ${nombre}`} className="max-h-full max-w-full object-contain" />
            </div>
            <p className="text-[13px] text-texto-suave">
              {elegida.archivo.name} · {kb(elegida.archivo.size)}
              {version ? ` · Reemplazará a${el === "el" ? "l" : " la"} ${nombre} actual.` : ""}
            </p>
            <div className="flex justify-end gap-2.5">
              <Boton variante="secundario" onClick={descartar} disabled={subiendo}>
                Cancelar
              </Boton>
              <Boton onClick={confirmarSubida} disabled={subiendo}>
                {subiendo ? "Guardando…" : `Usar como ${nombre}`}
              </Boton>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmarAccion
        abierto={confirmandoQuitar}
        titulo={`¿Quitar ${el} ${nombre}?`}
        textoConfirmar={`Quitar ${nombre}`}
        pendiente={quitando}
        onCancelar={() => setConfirmandoQuitar(false)}
        onConfirmar={confirmarQuitar}
      >
        <p>
          Las cotizaciones nuevas saldrán {sinNombre}. Las anteriores no cambian. Puedes subir otra imagen cuando quieras.
        </p>
      </ConfirmarAccion>
    </div>
  );
}
