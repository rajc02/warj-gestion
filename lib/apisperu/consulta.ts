import type { TipoDoc } from "@/lib/clientes/documento";

const BASE = "https://dniruc.apisperu.com/api/v1";
export const TIEMPO_MAXIMO_MS = 8000;

export type DatosRuc = {
  nombre: string;
  // Dirección fiscal ya armada: calle - distrito - provincia - departamento.
  direccion: string;
  estado: string;
  condicion: string;
};
export type DatosDni = { nombre: string };

export type MotivoFalla =
  | "sin_token"
  | "token_invalido"
  | "no_encontrado"
  | "limite"
  | "sin_conexion"
  | "respuesta_invalida";

export type ResultadoConsulta =
  | { ok: true; tipo: "ruc"; datos: DatosRuc }
  | { ok: true; tipo: "dni"; datos: DatosDni }
  | { ok: false; motivo: MotivoFalla; mensaje: string };

// Mensajes para la persona. Nunca llevan texto de la API ni de la red.
const MENSAJES: Record<MotivoFalla, string> = {
  sin_token: "La consulta automática no está configurada.",
  token_invalido: "El servicio rechazó la consulta automática (revisa el token de APIsPERU).",
  no_encontrado: "No se encontraron datos para ese documento.",
  limite: "Ya se usaron las consultas del mes o el servicio las limitó.",
  sin_conexion: "No se pudo consultar el servicio en este momento.",
  respuesta_invalida: "El servicio respondió algo que no se pudo leer.",
};
const falla = (motivo: MotivoFalla): ResultadoConsulta => ({ ok: false, motivo, mensaje: MENSAJES[motivo] });

// SUNAT devuelve "-" o "" cuando un dato no existe.
function limpio(valor: unknown): string {
  if (typeof valor !== "string") return "";
  const t = valor.replace(/\s+/g, " ").trim();
  return /^[-\s]*$/.test(t) ? "" : t;
}

// "AV. X 123" + distrito + provincia + departamento, sin repetir lo que ya trae
// la calle ni dos partes seguidas iguales (Lima - Lima).
export function armarDireccion(d: { direccion?: unknown; distrito?: unknown; provincia?: unknown; departamento?: unknown }): string {
  const partes: string[] = [];
  const calle = limpio(d.direccion);
  if (calle) partes.push(calle);
  for (const extra of [limpio(d.distrito), limpio(d.provincia), limpio(d.departamento)]) {
    if (!extra) continue;
    const yaEsta = partes.some((p) => p.toUpperCase().includes(extra.toUpperCase()));
    if (!yaEsta) partes.push(extra);
  }
  return partes.join(" - ");
}

// Apellidos primero, como se escribe en documentos: "QUISPE MAMANI JUAN CARLOS".
export function nombreDeDni(d: { nombres?: unknown; apellidoPaterno?: unknown; apellidoMaterno?: unknown }): string {
  return [limpio(d.apellidoPaterno), limpio(d.apellidoMaterno), limpio(d.nombres)].filter(Boolean).join(" ");
}

function esObjeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

type Entrada = {
  tipo: TipoDoc;
  numero: string;
  token: string | undefined;
  // Se puede cambiar en las pruebas; en producción es el fetch de siempre.
  buscar?: typeof fetch;
  tiempoMs?: number;
};

// Consulta SUNAT (RUC) o RENIEC (DNI) por APIsPERU. El token viaja en la cabecera
// Authorization, no en la dirección: así no queda en logs ni en mensajes de error.
// Su documentación solo menciona ?token=, pero la cabecera se comprobó con una
// consulta real; si dejara de funcionar, la respuesta sería "token_invalido".
export async function consultarDocumento(entrada: Entrada): Promise<ResultadoConsulta> {
  const token = entrada.token?.trim();
  if (!token) return falla("sin_token");

  const url = `${BASE}/${entrada.tipo}/${entrada.numero}`;
  let respuesta: Response;
  try {
    respuesta = await (entrada.buscar ?? fetch)(url, {
      method: "GET",
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(entrada.tiempoMs ?? TIEMPO_MAXIMO_MS),
    });
  } catch {
    // No se conserva el error de red, por si trajera datos de la consulta.
    return falla("sin_conexion");
  }

  if (respuesta.status === 401 || respuesta.status === 403) return falla("token_invalido");
  if (respuesta.status === 404) return falla("no_encontrado");
  if (respuesta.status === 429) return falla("limite");
  if (respuesta.status >= 500) return falla("sin_conexion");

  let cuerpo: unknown;
  try {
    cuerpo = await respuesta.json();
  } catch {
    return falla("respuesta_invalida");
  }
  if (!esObjeto(cuerpo)) return falla("respuesta_invalida");

  // Un "no encontrado" llega con código 200 y {success:false, message}.
  if (cuerpo.success === false || (!respuesta.ok && typeof cuerpo.message === "string")) {
    const mensaje = typeof cuerpo.message === "string" ? cuerpo.message.toLowerCase() : "";
    if (/token/.test(mensaje)) return falla("token_invalido");
    if (/l[ií]mite|excedi|consultas|cuota/.test(mensaje)) return falla("limite");
    return falla("no_encontrado");
  }
  if (!respuesta.ok) return falla("sin_conexion");

  if (entrada.tipo === "ruc") {
    const nombre = limpio(cuerpo.razonSocial);
    if (!nombre) return falla("no_encontrado");
    return {
      ok: true,
      tipo: "ruc",
      datos: {
        nombre,
        direccion: armarDireccion(cuerpo),
        estado: limpio(cuerpo.estado).toUpperCase(),
        condicion: limpio(cuerpo.condicion).toUpperCase(),
      },
    };
  }
  const nombre = nombreDeDni(cuerpo);
  if (!nombre) return falla("no_encontrado");
  return { ok: true, tipo: "dni", datos: { nombre } };
}
