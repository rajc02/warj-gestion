import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/app/generated/prisma/client";
import { urlBdPrueba } from "./url-bd-prueba";

export function crearDbPrueba(): PrismaClient {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: urlBdPrueba() }),
  });
}

// Vacía las tablas de datos entre pruebas.
export async function limpiarBd(db: PrismaClient): Promise<void> {
  await db.$executeRawUnsafe(
    'TRUNCATE TABLE "sesion", "intento_acceso", "usuario", "empresa_imagen", "empresa", ' +
      '"gasto_fijo", "cuenta", "categoria", "producto", "consulta_apisperu", "ajuste_consultas_apisperu", "cliente", "direccion_cliente" RESTART IDENTITY CASCADE',
  );
}

export async function crearUsuarioPrueba(
  db: PrismaClient,
  datos: { rucLogin?: string; activo?: boolean; hashContrasena?: string } = {},
) {
  return db.usuario.create({
    data: {
      rucLogin: datos.rucLogin ?? "20556171123",
      hashContrasena: datos.hashContrasena ?? "hash-de-prueba",
      nombre: "Usuario de prueba",
      activo: datos.activo ?? true,
    },
  });
}
