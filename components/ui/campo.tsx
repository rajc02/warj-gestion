"use client";

import { useId, type InputHTMLAttributes } from "react";

export function Campo({
  etiqueta,
  error,
  ayuda,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  etiqueta: string;
  error?: string;
  ayuda?: string;
}) {
  const id = useId();
  const idMensaje = `${id}-mensaje`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {etiqueta}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || ayuda ? idMensaje : undefined}
        className={`h-11 w-full rounded-xl border bg-tarjeta px-3.5 text-sm outline-none focus:border-primario focus:ring-2 focus:ring-primario-suave ${
          error ? "border-error" : "border-borde"
        }`}
        {...props}
      />
      {error ? (
        <p id={idMensaje} className="mt-1.5 text-[13px] font-medium text-error">
          {error}
        </p>
      ) : ayuda ? (
        <p id={idMensaje} className="mt-1.5 text-[13px] text-texto-suave">
          {ayuda}
        </p>
      ) : null}
    </div>
  );
}
