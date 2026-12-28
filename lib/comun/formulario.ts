import type { z } from "zod";

// Error con mensaje listo para mostrarle a la persona.
export class ErrorAjustes extends Error {}

// Error de regla que corresponde a un campo concreto del formulario.
export class ErrorDeCampo extends ErrorAjustes {
  constructor(
    readonly campo: string,
    mensaje: string,
  ) {
    super(mensaje);
  }
}

export type EstadoForm = {
  ok?: string;
  // Id del registro recién creado, para que la pantalla pueda mostrarlo.
  id?: number;
  error?: string;
  // Mensaje por campo, para mostrarlo debajo de cada uno.
  errores?: Record<string, string>;
  // Lo que se envió. Con un error, el formulario vuelve a mostrarlo: React
  // reinicia los campos después de cada acción y se perdería lo escrito.
  valores?: Record<string, string>;
};

export const SOLO_LECTURA = "Tu usuario solo puede ver los ajustes, no cambiarlos.";

export function erroresDeZod(error: z.ZodError): Record<string, string> {
  const errores: Record<string, string> = {};
  for (const problema of error.issues) {
    const campo = String(problema.path[0] ?? "");
    errores[campo] ??= problema.message;
  }
  return errores;
}

// La base rechaza borrar algo que otra tabla todavía referencia (código P2003).
// Sirve de red de seguridad si alguien lo usó justo después de abrir la pantalla.
export function esErrorDeReferencia(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "P2003";
}
