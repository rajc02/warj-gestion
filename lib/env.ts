import "server-only";
import { z } from "zod";

// Solo el servidor lee estas variables. Si falta una obligatoria o tiene
// un formato inválido, la app falla al arrancar y no a mitad de una acción.
const esquema = z.object({
  DATABASE_URL: z.string().min(1),
  // Mínimo 32 caracteres para que la cookie de sesión no sea adivinable.
  SESSION_SECRET: z.string().min(32),

  // Reservadas: se vuelven obligatorias cuando se use cada función.
  APISPERU_TOKEN: z.string().min(1).optional(),
  S3_ENDPOINT: z.url().optional(),
  S3_REGION: z.string().min(1).optional(),
  S3_BUCKET: z.string().min(1).optional(),
  S3_ACCESS_KEY_ID: z.string().min(1).optional(),
  S3_SECRET_ACCESS_KEY: z.string().min(1).optional(),
});

// Una variable vacía (como en .env.example) cuenta como no definida.
const entorno = Object.fromEntries(
  Object.entries(process.env).filter(([, valor]) => valor !== ""),
);

const resultado = esquema.safeParse(entorno);

if (!resultado.success) {
  // Solo se listan los nombres de las variables, nunca sus valores.
  const campos = [
    ...new Set(resultado.error.issues.map((i) => String(i.path[0]))),
  ];
  throw new Error(
    `Variables de entorno inválidas o faltantes: ${campos.join(", ")}`,
  );
}

export const env = resultado.data;
