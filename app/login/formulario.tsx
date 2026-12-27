"use client";

import { useActionState } from "react";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { ingresar, type EstadoLogin } from "./acciones";

export function FormularioLogin() {
  const [estado, accion, pendiente] = useActionState<EstadoLogin, FormData>(ingresar, {});

  return (
    <form action={accion} className="flex flex-col gap-4" noValidate>
      {estado.error ? (
        <p
          role="alert"
          className="rounded-xl bg-error-fondo px-3.5 py-3 text-sm font-medium text-error"
        >
          {estado.error}
        </p>
      ) : null}

      <Campo
        etiqueta="RUC"
        name="ruc"
        inputMode="numeric"
        autoComplete="username"
        placeholder="11 dígitos"
        defaultValue={estado.ruc}
        error={estado.errores?.ruc}
        required
        autoFocus
      />
      <Campo
        etiqueta="Contraseña"
        name="contrasena"
        type="password"
        autoComplete="current-password"
        error={estado.errores?.contrasena}
        ayuda="Es la contraseña de WARJ Gestión, no tu Clave SOL."
        required
      />

      <label className="flex items-center gap-2.5 text-sm">
        <input
          type="checkbox"
          name="recordar"
          className="size-[18px] accent-primario"
        />
        Recordar este equipo por 30 días
      </label>

      <Boton type="submit" disabled={pendiente} className="mt-1 w-full">
        {pendiente ? "Ingresando…" : "Ingresar"}
      </Boton>
    </form>
  );
}
