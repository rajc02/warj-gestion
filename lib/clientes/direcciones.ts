import type { PrismaClient } from "@/app/generated/prisma/client";
import { ErrorAjustes, ErrorDeCampo } from "@/lib/comun/formulario";
import type { DatosDireccion } from "./esquemas";

type Tx = Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0];

async function cargarCliente(tx: Tx, clienteId: number) {
  const cliente = await tx.cliente.findUnique({
    where: { id: clienteId },
    select: { tipoDoc: true, direcciones: { orderBy: { id: "asc" } } },
  });
  if (!cliente) throw new ErrorAjustes("El cliente no existe.");
  return cliente;
}

// Reglas comunes de agregar y editar. "propia" es la que se edita (no choca consigo misma).
function validar(
  cliente: Awaited<ReturnType<typeof cargarCliente>>,
  datos: DatosDireccion,
  propia?: number,
) {
  if (datos.tipo === "fiscal" && cliente.tipoDoc === "dni") {
    throw new ErrorDeCampo("tipo", "Un cliente con DNI no tiene dirección fiscal.");
  }
  const otras = cliente.direcciones.filter((d) => d.id !== propia);
  if (datos.tipo === "fiscal" && otras.some((d) => d.tipo === "fiscal")) {
    throw new ErrorDeCampo("tipo", "Este cliente ya tiene una dirección fiscal.");
  }
  if (otras.some((d) => d.direccion.toLowerCase() === datos.direccion.toLowerCase())) {
    throw new ErrorDeCampo("direccion", "Esa dirección ya está registrada.");
  }
}

// La primera dirección que se agrega siempre queda como principal.
export async function agregarDireccion(db: PrismaClient, clienteId: number, datos: DatosDireccion) {
  return db.$transaction(async (tx) => {
    const cliente = await cargarCliente(tx, clienteId);
    validar(cliente, datos);
    const principal = datos.principal || cliente.direcciones.length === 0;
    if (principal) await tx.direccionCliente.updateMany({ where: { clienteId }, data: { principal: false } });
    return tx.direccionCliente.create({ data: { clienteId, direccion: datos.direccion, tipo: datos.tipo, principal } });
  });
}

export async function actualizarDireccion(db: PrismaClient, clienteId: number, id: number, datos: DatosDireccion) {
  return db.$transaction(async (tx) => {
    const cliente = await cargarCliente(tx, clienteId);
    const actual = cliente.direcciones.find((d) => d.id === id);
    if (!actual) throw new ErrorAjustes("La dirección no existe.");
    validar(cliente, datos, id);
    if (actual.principal && !datos.principal) {
      throw new ErrorDeCampo("principal", "Debe haber una dirección principal: marca otra como principal.");
    }
    if (datos.principal && !actual.principal) {
      await tx.direccionCliente.updateMany({ where: { clienteId }, data: { principal: false } });
    }
    return tx.direccionCliente.update({
      where: { id },
      data: { direccion: datos.direccion, tipo: datos.tipo, principal: datos.principal },
    });
  });
}

export async function marcarDireccionPrincipal(db: PrismaClient, clienteId: number, id: number) {
  await db.$transaction(async (tx) => {
    const cliente = await cargarCliente(tx, clienteId);
    if (!cliente.direcciones.some((d) => d.id === id)) throw new ErrorAjustes("La dirección no existe.");
    await tx.direccionCliente.updateMany({ where: { clienteId }, data: { principal: false } });
    await tx.direccionCliente.update({ where: { id }, data: { principal: true } });
  });
}

// Si se quita la principal, pasa a serlo la fiscal y, si no hay, la más antigua.
export async function quitarDireccion(db: PrismaClient, clienteId: number, id: number) {
  await db.$transaction(async (tx) => {
    const cliente = await cargarCliente(tx, clienteId);
    const quitar = cliente.direcciones.find((d) => d.id === id);
    if (!quitar) throw new ErrorAjustes("La dirección no existe.");
    await tx.direccionCliente.delete({ where: { id } });
    const quedan = cliente.direcciones.filter((d) => d.id !== id);
    if (quitar.principal && quedan.length > 0) {
      const nueva = quedan.find((d) => d.tipo === "fiscal") ?? quedan[0];
      await tx.direccionCliente.update({ where: { id: nueva.id }, data: { principal: true } });
    }
  });
}
