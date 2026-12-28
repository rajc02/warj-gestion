import type { PrismaClient } from "@/app/generated/prisma/client";
import { ErrorAjustes, ErrorDeCampo, esErrorDeReferencia } from "@/lib/comun/formulario";
import type { DatosCliente, DatosNuevoCliente } from "./esquemas";

const ORDEN_DIRECCIONES = [{ tipo: "asc" as const }, { id: "asc" as const }];

// La fiscal va primero (el orden del enum: fiscal, obra, otra), luego por antigüedad.
export async function listarClientes(db: PrismaClient) {
  return db.cliente.findMany({
    orderBy: [{ activo: "desc" }, { nombre: "asc" }, { id: "asc" }],
    include: { direcciones: { orderBy: ORDEN_DIRECCIONES } },
  });
}

export async function obtenerCliente(db: PrismaClient, id: number) {
  return db.cliente.findUnique({ where: { id }, include: { direcciones: { orderBy: ORDEN_DIRECCIONES } } });
}

export async function buscarPorDocumento(db: PrismaClient, numeroDoc: string) {
  return db.cliente.findUnique({ where: { numeroDoc }, select: { id: true, activo: true, nombre: true } });
}

export async function crearCliente(db: PrismaClient, datos: DatosNuevoCliente) {
  const { tipo, numero } = datos.documento;
  try {
    return await db.cliente.create({
      data: {
        tipoDoc: tipo,
        numeroDoc: numero,
        nombre: datos.nombre,
        contacto: datos.contacto,
        telefono: datos.telefono,
        email: datos.email,
        // Solo un RUC tiene estado en SUNAT; el de un DNI se ignora aunque llegue.
        estadoSunat: tipo === "ruc" ? datos.estadoSunat : "",
        condicionSunat: tipo === "ruc" ? datos.condicionSunat : "",
        // Un DNI no tiene dirección fiscal: la primera que se agregue será la principal.
        direcciones:
          tipo === "ruc" && datos.direccionFiscal
            ? { create: { direccion: datos.direccionFiscal, tipo: "fiscal", principal: true } }
            : undefined,
      },
      include: { direcciones: true },
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new ErrorDeCampo("documento", "Ya existe un cliente con ese documento.");
    }
    throw error;
  }
}

// El tipo y el número de documento no se editan: no están en los datos.
export async function actualizarCliente(db: PrismaClient, id: number, datos: DatosCliente) {
  if (!(await obtenerCliente(db, id))) throw new ErrorAjustes("El cliente no existe.");
  return db.cliente.update({ where: { id }, data: datos });
}

export async function cambiarEstadoCliente(db: PrismaClient, id: number, activo: boolean) {
  if (!(await obtenerCliente(db, id))) throw new ErrorAjustes("El cliente no existe.");
  await db.cliente.update({ where: { id }, data: { activo } });
}

// Cuando existan cotizaciones y proyectos (Etapas 3 y 4), su clave foránea hacia
// cliente debe ser RESTRICT y cada una suma aquí su conteo, como en Ajustes.
export function describirUsoCliente(): string | null {
  return null;
}

export async function eliminarCliente(db: PrismaClient, id: number) {
  if (!(await obtenerCliente(db, id))) throw new ErrorAjustes("El cliente no existe.");
  try {
    await db.cliente.delete({ where: { id } });
  } catch (error) {
    if (esErrorDeReferencia(error)) {
      throw new ErrorAjustes("El cliente ya se usó, así que no se puede eliminar. Puedes desactivarlo.");
    }
    throw error;
  }
}
