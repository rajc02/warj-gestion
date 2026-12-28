import type { PrismaClient } from "@/app/generated/prisma/client";
import { consultarRegistrando } from "@/lib/apisperu/uso";
import { buscarPorDocumento } from "./clientes";
import { leerDocumento, type TipoDoc } from "./documento";
import { avisoDeSunat } from "./sunat";

export type ResultadoBusqueda =
  | { tipo: "invalido"; mensaje: string }
  // Ya está en la cartera: se abre su ficha y no se gasta una consulta.
  | { tipo: "existente"; clienteId: number; nombre: string; activo: boolean }
  // La API devolvió datos para confirmar y completar.
  | {
      tipo: "propuesta";
      documento: { tipo: TipoDoc; numero: string };
      nombre: string;
      direccionFiscal: string;
      estadoSunat: string;
      condicionSunat: string;
      aviso: string | null;
    }
  // Sin token, sin internet, sin resultado o sin consultas: se escribe a mano.
  | { tipo: "manual"; documento: { tipo: TipoDoc; numero: string }; mensaje: string };

export async function buscarDocumento(
  db: PrismaClient,
  texto: string,
  opciones: { token: string | undefined; buscar?: typeof fetch; ahora?: Date },
): Promise<ResultadoBusqueda> {
  const leido = leerDocumento(texto);
  if (!leido.ok) return { tipo: "invalido", mensaje: leido.mensaje };
  const documento = { tipo: leido.tipo, numero: leido.numero };

  const existente = await buscarPorDocumento(db, leido.numero);
  if (existente) return { tipo: "existente", clienteId: existente.id, nombre: existente.nombre, activo: existente.activo };

  const r = await consultarRegistrando(db, { ...documento, token: opciones.token, buscar: opciones.buscar }, opciones.ahora);
  if (!r.ok) return { tipo: "manual", documento, mensaje: `${r.mensaje} Escribe los datos a mano.` };

  if (r.tipo === "ruc") {
    return {
      tipo: "propuesta",
      documento,
      nombre: r.datos.nombre,
      direccionFiscal: r.datos.direccion,
      estadoSunat: r.datos.estado,
      condicionSunat: r.datos.condicion,
      aviso: avisoDeSunat(r.datos.estado, r.datos.condicion),
    };
  }
  return { tipo: "propuesta", documento, nombre: r.datos.nombre, direccionFiscal: "", estadoSunat: "", condicionSunat: "", aviso: null };
}
