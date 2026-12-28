"use client";

import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";
import { useAviso } from "@/components/ui/aviso";
import { AvisoForm } from "@/components/ui/aviso-form";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { ConfirmarCambios } from "@/components/ui/confirmar-cambios";
import { Modal } from "@/components/ui/modal";
import { errorDeContador } from "@/lib/apisperu/contador";
import type { EstadoForm } from "@/lib/comun/formulario";
import { ajustarContador } from "./acciones";

export function AjustarContador({ usadas, mes }: { usadas: number; mes: string }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <Boton variante="secundario" className="h-9 px-3.5 text-[13px]" onClick={() => setAbierto(true)}>
        Ajustar contador del mes
      </Boton>
      <Modal abierto={abierto} titulo="Ajustar contador del mes" onCerrar={() => setAbierto(false)} ancho="sm">
        {abierto ? <Formulario usadas={usadas} mes={mes} onCerrar={() => setAbierto(false)} /> : null}
      </Modal>
    </>
  );
}

function Formulario({ usadas, mes, onCerrar }: { usadas: number; mes: string; onCerrar: () => void }) {
  const avisar = useAviso();
  const [estado, accion, pendiente] = useActionState<EstadoForm, FormData>(ajustarContador, {});
  const [porConfirmar, setPorConfirmar] = useState<FormData | null>(null);

  useEffect(() => {
    if (estado.ok) {
      avisar(estado.ok);
      onCerrar();
    }
  }, [estado, avisar, onCerrar]);

  function alEnviar(evento: FormEvent<HTMLFormElement>) {
    const datos = new FormData(evento.currentTarget);
    const texto = String(datos.get("usadas") ?? "");
    // Si no es válido se envía igual y el servidor explica el error.
    if (errorDeContador(texto)) return;
    evento.preventDefault();
    if (Number(texto.trim()) === usadas) {
      avisar("No hiciste cambios.");
      onCerrar();
    } else setPorConfirmar(datos);
  }

  const nuevo = porConfirmar ? Number(String(porConfirmar.get("usadas")).trim()) : 0;
  return (
    <>
      <form action={accion} onSubmit={alEnviar} className="flex flex-col gap-4" noValidate>
        <AvisoForm ok={estado.ok} error={estado.error} />
        <p className="text-sm text-texto-suave">
          Escribe cuántas consultas lleva {mes} según el panel de APIsPERU. Las que hagas desde ahora se suman a ese número.
        </p>
        <Campo
          etiqueta="Consultas de este mes"
          name="usadas"
          inputMode="numeric"
          defaultValue={estado.valores?.usadas ?? String(usadas)}
          error={estado.errores?.usadas}
          ayuda="Un número entero de 0 a 1,000."
          autoFocus
          required
        />
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Boton variante="secundario" onClick={onCerrar} disabled={pendiente}>
            Cancelar
          </Boton>
          <Boton type="submit" disabled={pendiente}>
            {pendiente ? "Guardando…" : "Guardar"}
          </Boton>
        </div>
      </form>
      <ConfirmarCambios
        abierto={porConfirmar !== null}
        cambios={[{ campo: `Consultas de ${mes}`, antes: usadas.toLocaleString("en-US"), despues: nuevo.toLocaleString("en-US") }]}
        pendiente={pendiente}
        onVolver={() => setPorConfirmar(null)}
        onConfirmar={() => {
          const datos = porConfirmar;
          setPorConfirmar(null);
          if (datos) startTransition(() => accion(datos));
        }}
      />
    </>
  );
}
