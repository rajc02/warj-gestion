import { cambiosEntre, type Cambio } from "@/lib/cambios";

type DatosCategoriaTexto = { nombre: string; tipo: string };

const TIPOS: Record<string, string> = { gasto: "Gasto", ingreso: "Ingreso" };

// El "antes → después" que se muestra al guardar una edición. Devuelve null si
// lo escrito no es válido: se envía igual y el servidor explica el error.
export function cambiosDeCategoria(antes: DatosCategoriaTexto, despues: DatosCategoriaTexto): Cambio[] | null {
  const nombre = despues.nombre.trim();
  if (!nombre || !(despues.tipo in TIPOS) || !(antes.tipo in TIPOS)) return null;
  return cambiosEntre([
    { campo: "Nombre", antes: antes.nombre, despues: nombre },
    { campo: "Tipo", antes: TIPOS[antes.tipo], despues: TIPOS[despues.tipo] },
  ]);
}
