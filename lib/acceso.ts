import type { PrismaClient } from "@/app/generated/prisma/client";
import { hashearContrasena, verificarContrasena } from "@/lib/contrasena";
import { esRucValido, normalizarRuc } from "@/lib/ruc";

export const MAX_INTENTOS_FALLIDOS = 5;
export const BLOQUEO_MS = 15 * 60 * 1000;
const DIAS_HISTORIAL = 30;

export type ResultadoAcceso =
  | { ok: true; usuarioId: number }
  // Mismo resultado para RUC inexistente, contraseña mala o usuario inactivo.
  | { ok: false; motivo: "credenciales" }
  | { ok: false; motivo: "bloqueado"; hasta: Date };

// Hash de relleno: si el RUC no existe igual se calcula un argon2, para que
// la respuesta tarde lo mismo y no delate qué RUC están registrados.
let hashRelleno: Promise<string> | undefined;
function obtenerHashRelleno(): Promise<string> {
  hashRelleno ??= hashearContrasena(`relleno-${Math.random()}-${Date.now()}`);
  return hashRelleno;
}

// Todo el intento corre en una transacción con un candado por RUC, así que
// 100 intentos simultáneos se atienden uno por uno y se cuentan bien.
export async function autenticar(
  db: PrismaClient,
  datos: { ruc: string; contrasena: string },
  ahora: Date = new Date(),
): Promise<ResultadoAcceso> {
  const ruc = normalizarRuc(datos.ruc);
  // Un RUC mal formado no se registra: evita llenar la tabla con basura.
  if (!esRucValido(ruc)) return { ok: false, motivo: "credenciales" };

  return db.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${ruc}))`;

      const ultimoExito = await tx.intentoAcceso.findFirst({
        where: { ruc, exitoso: true },
        orderBy: { creadoEn: "desc" },
        select: { creadoEn: true },
      });
      // Racha de fallos desde el último acceso correcto, del más nuevo al más viejo.
      const fallos = await tx.intentoAcceso.findMany({
        where: {
          ruc,
          exitoso: false,
          ...(ultimoExito ? { creadoEn: { gt: ultimoExito.creadoEn } } : {}),
        },
        orderBy: { creadoEn: "desc" },
        take: MAX_INTENTOS_FALLIDOS,
        select: { creadoEn: true },
      });

      // Bloquea cuando los últimos 5 fallos ocurrieron dentro de 15 minutos, y
      // dura 15 minutos desde el último. Los fallos espaciados no se acumulan.
      // Mientras está bloqueado no se verifica la contraseña ni se suman
      // intentos, para que insistir no alargue el bloqueo del dueño.
      const cincoSeguidos =
        fallos.length === MAX_INTENTOS_FALLIDOS &&
        fallos[0].creadoEn.getTime() - fallos[MAX_INTENTOS_FALLIDOS - 1].creadoEn.getTime() <
          BLOQUEO_MS;
      if (cincoSeguidos) {
        const hasta = new Date(fallos[0].creadoEn.getTime() + BLOQUEO_MS);
        if (hasta > ahora) {
          return { ok: false as const, motivo: "bloqueado" as const, hasta };
        }
      }

      const usuario = await tx.usuario.findUnique({ where: { rucLogin: ruc } });
      const contrasenaCorrecta = await verificarContrasena(
        usuario?.hashContrasena ?? (await obtenerHashRelleno()),
        datos.contrasena,
      );
      const exitoso = Boolean(usuario?.activo) && contrasenaCorrecta;

      await tx.intentoAcceso.create({ data: { ruc, exitoso, creadoEn: ahora } });

      if (!exitoso || !usuario) return { ok: false as const, motivo: "credenciales" as const };

      await tx.usuario.update({
        where: { id: usuario.id },
        data: { ultimoAcceso: ahora },
      });
      return { ok: true as const, usuarioId: usuario.id };
    },
    { timeout: 15000 },
  );
}

export async function limpiarIntentosAntiguos(
  db: PrismaClient,
  ahora: Date = new Date(),
): Promise<number> {
  const limite = new Date(ahora.getTime() - DIAS_HISTORIAL * 24 * 60 * 60 * 1000);
  const { count } = await db.intentoAcceso.deleteMany({
    where: { creadoEn: { lt: limite } },
  });
  return count;
}
