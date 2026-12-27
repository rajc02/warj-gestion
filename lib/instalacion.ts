import type { PrismaClient } from "@/app/generated/prisma/client";
import { contrasenaSchema, hashearContrasena } from "@/lib/contrasena";
import { rucSchema } from "@/lib/ruc";
import { z } from "zod";

export const RAZON_SOCIAL_POR_DEFECTO = "WARJ DISTRIBUIDORES S.A.C.";

// Las tres cuentas con las que arranca WARJ; los saldos iniciales se
// completan después en Ajustes → Cuentas.
export const CUENTAS_INICIALES = [
  { nombre: "BCP cuenta corriente", tipo: "banco" },
  { nombre: "Banco de la Nación (detracciones)", tipo: "banco" },
  { nombre: "Caja chica", tipo: "caja" },
] as const;

export class ErrorInstalacion extends Error {}

const datosSchema = z.object({
  ruc: rucSchema,
  nombre: z.string().trim().min(1, "Escribe el nombre del usuario").max(100),
  contrasena: contrasenaSchema,
  razonSocial: z.string().trim().min(1).max(200).default(RAZON_SOCIAL_POR_DEFECTO),
});

export type DatosInstalacion = z.input<typeof datosSchema>;

// La fecha de los saldos iniciales es el día de hoy en Lima, no en UTC:
// de noche el día UTC ya cambió.
export function hoyEnLima(ahora: Date): Date {
  const dia = ahora.toLocaleDateString("en-CA", { timeZone: "America/Lima" });
  return new Date(`${dia}T00:00:00.000Z`);
}

// Crea el primer usuario administrador, la fila de empresa y las cuentas
// iniciales. Solo corre sobre una instalación vacía: no es una pantalla.
export async function instalar(
  db: PrismaClient,
  entrada: DatosInstalacion,
  ahora: Date = new Date(),
) {
  const resultado = datosSchema.safeParse(entrada);
  if (!resultado.success) {
    throw new ErrorInstalacion(resultado.error.issues.map((i) => i.message).join(". "));
  }
  const { ruc, nombre, contrasena, razonSocial } = resultado.data;
  const hash = await hashearContrasena(contrasena);

  return db.$transaction(async (tx) => {
    // Candado: dos comandos a la vez no pueden crear dos usuarios.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('instalacion'))`;

    if ((await tx.usuario.count()) > 0) {
      throw new ErrorInstalacion(
        "Ya existe un usuario. Este comando solo crea el primero.",
      );
    }

    const usuario = await tx.usuario.create({
      data: { rucLogin: ruc, hashContrasena: hash, nombre, rol: "admin" },
    });

    // El usuario entra con el RUC de la empresa, así que es el mismo.
    const empresa =
      (await tx.empresa.findFirst()) ??
      (await tx.empresa.create({ data: { ruc, razonSocial } }));

    const fecha = hoyEnLima(ahora);
    await tx.cuenta.createMany({
      data: CUENTAS_INICIALES.map((c) => ({ ...c, fechaSaldoInicial: fecha })),
      skipDuplicates: true,
    });

    return { usuarioId: usuario.id, empresaId: empresa.id, cuentas: CUENTAS_INICIALES.length };
  });
}
