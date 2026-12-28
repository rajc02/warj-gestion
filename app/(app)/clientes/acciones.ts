"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { ErrorAjustes, ErrorDeCampo, SOLO_LECTURA, erroresDeZod, type EstadoForm } from "@/lib/comun/formulario";
import { buscarDocumento, type ResultadoBusqueda } from "@/lib/clientes/buscar-documento";
import { actualizarCliente, cambiarEstadoCliente, crearCliente, eliminarCliente } from "@/lib/clientes/clientes";
import { actualizarDireccion, agregarDireccion, marcarDireccionPrincipal, quitarDireccion } from "@/lib/clientes/direcciones";
import { datosClienteSchema, direccionSchema, nuevoClienteSchema } from "@/lib/clientes/esquemas";
import { exigirSesion } from "@/lib/sesion";

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "");
const ruta = () => revalidatePath("/clientes");

// Consulta datos de un documento. Gasta una consulta del mes si el cliente es nuevo,
// por eso la hace solo quien puede cambiar datos.
export async function buscarDocumentoAccion(documento: string): Promise<ResultadoBusqueda | { tipo: "error"; mensaje: string }> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { tipo: "error", mensaje: SOLO_LECTURA };
  if (typeof documento !== "string" || documento.length > 40) return { tipo: "invalido", mensaje: "Escribe un RUC de 11 dígitos o un DNI de 8." };
  return buscarDocumento(db, documento, { token: env.APISPERU_TOKEN });
}

export async function guardarCliente(_: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };

  const crudo = {
    documento: texto(formData, "documento"),
    nombre: texto(formData, "nombre"),
    contacto: texto(formData, "contacto"),
    telefono: texto(formData, "telefono"),
    email: texto(formData, "email"),
    estadoSunat: texto(formData, "estadoSunat"),
    condicionSunat: texto(formData, "condicionSunat"),
    direccionFiscal: texto(formData, "direccionFiscal"),
  };
  const idTexto = texto(formData, "id");
  const id = idTexto ? Number(idTexto) : null;
  if (idTexto && !Number.isInteger(id)) return { error: "El cliente no existe.", valores: crudo };

  try {
    if (id) {
      const v = datosClienteSchema.safeParse(crudo);
      if (!v.success) return { errores: erroresDeZod(v.error), valores: crudo };
      await actualizarCliente(db, id, v.data);
      ruta();
      return { ok: "Cliente guardado.", id };
    }
    const v = nuevoClienteSchema.safeParse(crudo);
    if (!v.success) return { errores: erroresDeZod(v.error), valores: crudo };
    const creado = await crearCliente(db, v.data);
    ruta();
    return { ok: "Cliente creado.", id: creado.id };
  } catch (error) {
    if (error instanceof ErrorDeCampo) return { errores: { [error.campo]: error.message }, valores: crudo };
    if (error instanceof ErrorAjustes) return { error: error.message, valores: crudo };
    throw error;
  }
}

async function comoAdmin(ejecutar: () => Promise<string>): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };
  try {
    const ok = await ejecutar();
    ruta();
    return { ok };
  } catch (error) {
    if (error instanceof ErrorAjustes) return { error: error.message };
    throw error;
  }
}
const esId = (n: unknown): n is number => Number.isInteger(n);

export async function cambiarEstado(id: number, activo: boolean): Promise<EstadoForm> {
  if (!esId(id) || typeof activo !== "boolean") return { error: "El cliente no existe." };
  return comoAdmin(async () => {
    await cambiarEstadoCliente(db, id, activo);
    return activo ? "Cliente reactivado." : "Cliente desactivado.";
  });
}

export async function eliminar(id: number): Promise<EstadoForm> {
  if (!esId(id)) return { error: "El cliente no existe." };
  return comoAdmin(async () => {
    await eliminarCliente(db, id);
    return "Cliente eliminado.";
  });
}

export async function guardarDireccion(_: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const usuario = await exigirSesion();
  if (usuario.rol !== "admin") return { error: SOLO_LECTURA };

  const crudo = { direccion: texto(formData, "direccion"), tipo: texto(formData, "tipo"), principal: texto(formData, "principal") };
  const clienteId = Number(texto(formData, "clienteId"));
  const idTexto = texto(formData, "id");
  const id = idTexto ? Number(idTexto) : null;
  if (!esId(clienteId) || (idTexto && !esId(id))) return { error: "El cliente no existe.", valores: crudo };

  const v = direccionSchema.safeParse({ ...crudo, principal: crudo.principal === "true" });
  if (!v.success) return { errores: erroresDeZod(v.error), valores: crudo };
  try {
    if (id) await actualizarDireccion(db, clienteId, id, v.data);
    else await agregarDireccion(db, clienteId, v.data);
  } catch (error) {
    if (error instanceof ErrorDeCampo) return { errores: { [error.campo]: error.message }, valores: crudo };
    if (error instanceof ErrorAjustes) return { error: error.message, valores: crudo };
    throw error;
  }
  ruta();
  return { ok: id ? "Dirección guardada." : "Dirección agregada." };
}

export async function quitarDireccionAccion(clienteId: number, id: number): Promise<EstadoForm> {
  if (!esId(clienteId) || !esId(id)) return { error: "La dirección no existe." };
  return comoAdmin(async () => {
    await quitarDireccion(db, clienteId, id);
    return "Dirección quitada.";
  });
}

export async function marcarPrincipalAccion(clienteId: number, id: number): Promise<EstadoForm> {
  if (!esId(clienteId) || !esId(id)) return { error: "La dirección no existe." };
  return comoAdmin(async () => {
    await marcarDireccionPrincipal(db, clienteId, id);
    return "Dirección principal cambiada.";
  });
}
