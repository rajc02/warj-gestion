import { db } from "@/lib/db";
import { obtenerImagen } from "@/lib/ajustes/empresa";
import { obtenerSesion } from "@/lib/sesion";

// Sirve el logo y la firma solo a quien tiene sesión; no son públicos.
export async function GET(
  request: Request,
  contexto: { params: Promise<{ tipo: string }> },
) {
  if (!(await obtenerSesion())) return new Response("No autorizado", { status: 401 });

  const { tipo } = await contexto.params;
  if (tipo !== "logo" && tipo !== "firma") return new Response("No encontrado", { status: 404 });

  const imagen = await obtenerImagen(db, tipo);
  if (!imagen) return new Response("No encontrado", { status: 404 });

  const etag = `"${imagen.actualizadoEn.getTime()}"`;
  const cabeceras = {
    ETag: etag,
    "Cache-Control": "private, no-cache",
    // Evita que el navegador "adivine" otro tipo y ejecute el archivo.
    "X-Content-Type-Options": "nosniff",
  };
  if (request.headers.get("if-none-match") === etag) {
    return new Response(null, { status: 304, headers: cabeceras });
  }
  return new Response(new Uint8Array(imagen.contenido), {
    headers: { ...cabeceras, "Content-Type": imagen.mime },
  });
}
