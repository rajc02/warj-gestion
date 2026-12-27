import { salir } from "@/app/acciones-sesion";
import { exigirSesion } from "@/lib/sesion";
import { nombrePropio } from "@/lib/texto";

const ETIQUETA_ROL = { admin: "Administrador", lectura: "Solo lectura" } as const;

// Lee la sesión, así que siempre va dentro de un <Suspense>. Si la sesión ya
// no vale, exigirSesion() redirige al login.
export async function PieUsuario() {
  const usuario = await exigirSesion();
  const nombre = nombrePropio(usuario.nombre);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3 px-1">
        <div
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primario-suave text-sm font-bold text-primario"
        >
          {nombre.charAt(0)}
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{nombre}</div>
          <div className="text-xs text-texto-suave">{ETIQUETA_ROL[usuario.rol]}</div>
        </div>
      </div>
      <form action={salir}>
        <button
          type="submit"
          className="w-full rounded-[10px] px-3 py-2 text-left text-sm font-medium text-texto-suave hover:bg-fondo hover:text-texto focus-visible:outline-2 focus-visible:outline-primario"
        >
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}

export function PieUsuarioCargando() {
  return (
    <div aria-hidden="true" className="flex items-center gap-3 px-1">
      <div className="size-9 rounded-full bg-fondo" />
      <div className="h-8 flex-1 rounded-lg bg-fondo" />
    </div>
  );
}
