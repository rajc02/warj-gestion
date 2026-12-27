"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { useAviso } from "@/components/ui/aviso";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { ConfirmarAccion } from "@/components/ui/confirmar-accion";
import type { EstadoForm } from "@/lib/ajustes/comun";
import { erroresDeCambioContrasena, MIN_CONTRASENA } from "@/lib/ajustes/contrasena-cambio";
import { cambiarMiContrasena } from "./acciones";

const VACIO = { actual: "", nueva: "", repetir: "" };

export function FormularioContrasena() {
  const avisar = useAviso();
  const [valores, setValores] = useState(VACIO);
  const [confirmando, setConfirmando] = useState(false);
  // El resultado se atiende aquí, justo tras la llamada, para que ocurra una sola vez.
  const [estado, enviar, pendiente] = useActionState<EstadoForm, FormData>(async (previo, datos) => {
    const r = await cambiarMiContrasena(previo, datos);
    if (r.ok) {
      setValores(VACIO);
      avisar(r.ok);
    } else if (r.error) {
      avisar(r.error, "error");
    }
    return r;
  }, {});
  const errores = estado.errores ?? {};

  const datos = () => {
    const f = new FormData();
    for (const [campo, valor] of Object.entries(valores)) f.set(campo, valor);
    return f;
  };
  const cambiar = (campo: keyof typeof VACIO) => (e: { target: { value: string } }) =>
    setValores((v) => ({ ...v, [campo]: e.target.value }));

  // Si lo escrito es válido se pide confirmar; si no, se envía igual y el
  // servidor explica cada error debajo de su campo.
  function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    if (Object.keys(erroresDeCambioContrasena(valores)).length === 0) setConfirmando(true);
    else startTransition(() => enviar(datos()));
  }

  return (
    <>
      <form onSubmit={alEnviar} className="flex max-w-md flex-col gap-4" noValidate>
        <Campo
          etiqueta="Contraseña actual"
          type="password"
          autoComplete="current-password"
          value={valores.actual}
          onChange={cambiar("actual")}
          error={errores.actual}
        />
        <Campo
          etiqueta="Contraseña nueva"
          type="password"
          autoComplete="new-password"
          value={valores.nueva}
          onChange={cambiar("nueva")}
          error={errores.nueva}
          ayuda={`Mínimo ${MIN_CONTRASENA} caracteres.`}
        />
        <Campo
          etiqueta="Repite la contraseña nueva"
          type="password"
          autoComplete="new-password"
          value={valores.repetir}
          onChange={cambiar("repetir")}
          error={errores.repetir}
        />
        <div>
          <Boton type="submit" disabled={pendiente}>
            {pendiente ? "Cambiando…" : "Cambiar contraseña"}
          </Boton>
        </div>
      </form>

      <ConfirmarAccion
        abierto={confirmando}
        titulo="¿Cambiar tu contraseña?"
        textoConfirmar="Cambiar contraseña"
        tono="primario"
        pendiente={pendiente}
        onCancelar={() => setConfirmando(false)}
        onConfirmar={() => {
          setConfirmando(false);
          startTransition(() => enviar(datos()));
        }}
      >
        Al cambiarla, cerraremos tu sesión en cualquier otro navegador o dispositivo donde hayas entrado. En este
        seguirás con la sesión abierta.
      </ConfirmarAccion>
    </>
  );
}
