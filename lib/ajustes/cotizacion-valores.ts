import { z } from "zod";
import { normalizarSaltos } from "@/lib/texto";

// Sin dependencias del servidor: el formulario lo usa para saber qué confirmar.
export const valoresCotizacionSchema = z.object({
  entrega: z.string().trim().max(200, "Máximo 200 caracteres"),
  formaPago: z.string().trim().max(200, "Máximo 200 caracteres"),
  // Vacío = las cotizaciones nuevas salen sin validez.
  validezDias: z
    .string()
    .trim()
    .transform((texto, ctx) => {
      if (texto === "") return null;
      const n = /^\d+$/.test(texto) ? Number(texto) : 0;
      if (n < 1 || n > 365) {
        ctx.addIssue({ code: "custom", message: "Escribe de 1 a 365 días, o déjalo vacío para no poner validez" });
        return z.NEVER;
      }
      return n;
    }),
  observaciones: z.string().transform(normalizarSaltos).pipe(z.string().trim().max(2000, "Máximo 2000 caracteres")),
});
export type ValoresCotizacion = z.output<typeof valoresCotizacionSchema>;

