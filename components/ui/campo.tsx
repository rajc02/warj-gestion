"use client";

import {
  useId,
  useState,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

function IconoOjo({ tachado }: { tachado: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {tachado ? <path d="M4 4l16 16" /> : null}
    </svg>
  );
}

export function Campo({
  etiqueta,
  error,
  ayuda,
  className = "",
  type,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  etiqueta: string;
  error?: string;
  ayuda?: string;
}) {
  const id = useId();
  const idMensaje = `${id}-mensaje`;
  const [visible, setVisible] = useState(false);
  // Un campo de contraseña lleva su propio botón para mostrar u ocultar el texto.
  const esContrasena = type === "password";

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {etiqueta}
      </label>
      <div className="relative">
        <input
          id={id}
          type={esContrasena && visible ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || ayuda ? idMensaje : undefined}
          className={`h-11 w-full rounded-xl border bg-tarjeta px-3.5 text-sm outline-none focus:border-primario focus:ring-2 focus:ring-primario-suave ${
            esContrasena ? "pr-11" : ""
          } ${error ? "border-error" : "border-borde"}`}
          {...props}
        />
        {esContrasena ? (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={visible}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-texto-suave hover:text-texto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primario"
          >
            <IconoOjo tachado={visible} />
          </button>
        ) : null}
      </div>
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

export function AreaTexto({
  etiqueta,
  error,
  ayuda,
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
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
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || ayuda ? idMensaje : undefined}
        className={`min-h-28 w-full rounded-xl border bg-tarjeta px-3.5 py-3 text-sm outline-none focus:border-primario focus:ring-2 focus:ring-primario-suave ${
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

export function Selector({
  etiqueta,
  error,
  ayuda,
  className = "",
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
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
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || ayuda ? idMensaje : undefined}
        className={`h-11 w-full rounded-xl border bg-tarjeta px-3 text-sm outline-none focus:border-primario focus:ring-2 focus:ring-primario-suave ${
          error ? "border-error" : "border-borde"
        }`}
        {...props}
      >
        {children}
      </select>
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
