import { z } from "zod";
import { leerDocumento } from "./documento";

// Sin dependencias del servidor: el formulario usa estas mismas reglas.
const espacios = (t: string) => t.replace(/\s+/g, " ").trim();

export const datosClienteSchema = z.object({
  nombre: z.string().transform(espacios).pipe(z.string().min(1, "Escribe el nombre o la razón social").max(200, "Máximo 200 caracteres")),
  contacto: z.string().transform(espacios).pipe(z.string().max(120, "Máximo 120 caracteres")),
  telefono: z
    .string()
    .transform(espacios)
    .pipe(z.string().max(30, "Máximo 30 caracteres").regex(/^[0-9 +().\-]*$/, "Usa solo números, espacios y + - ( )")),
  email: z
    .string()
    .transform((t) => t.trim())
    .pipe(z.string().max(120, "Máximo 120 caracteres"))
    .refine((t) => t === "" || z.email().safeParse(t).success, "Escribe un correo válido, como nombre@empresa.com"),
});
export type DatosCliente = z.output<typeof datosClienteSchema>;

export const nuevoClienteSchema = datosClienteSchema.extend({
  documento: z.string().transform((texto, ctx) => {
    const r = leerDocumento(texto);
    if (!r.ok) {
      ctx.addIssue({ code: "custom", message: r.mensaje });
      return z.NEVER;
    }
    return { tipo: r.tipo, numero: r.numero };
  }),
  // Vienen de la consulta a SUNAT; vacíos si se escribió a mano o es DNI.
  estadoSunat: z.string().transform(espacios).pipe(z.string().max(40)),
  condicionSunat: z.string().transform(espacios).pipe(z.string().max(40)),
  direccionFiscal: z.string().transform(espacios).pipe(z.string().max(300, "Máximo 300 caracteres")),
});
export type DatosNuevoCliente = z.output<typeof nuevoClienteSchema>;

export const direccionSchema = z.object({
  direccion: z.string().transform(espacios).pipe(z.string().min(1, "Escribe la dirección").max(300, "Máximo 300 caracteres")),
  tipo: z.enum(["fiscal", "obra", "otra"], { error: "Elige el tipo de dirección" }),
  principal: z.boolean(),
});
export type DatosDireccion = z.output<typeof direccionSchema>;
