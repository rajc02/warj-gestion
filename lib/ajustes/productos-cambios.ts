import { cambiosEntre, type Cambio } from "@/lib/cambios";
import { formatearSoles, leerMonto } from "@/lib/dinero";
import { normalizarSaltos } from "@/lib/texto";

type DatosProductoTexto = { descripcion: string; unidad: string; precioBase: string };

// El "antes → después" que se muestra al guardar una edición. Devuelve null si
// lo escrito no es válido: se envía igual y el servidor explica el error.
export function cambiosDeProducto(antes: DatosProductoTexto, despues: DatosProductoTexto): Cambio[] | null {
  const descripcion = normalizarSaltos(despues.descripcion).trim();
  const unidad = despues.unidad.trim();
  const precio = leerMonto(despues.precioBase);
  const precioAntes = leerMonto(antes.precioBase);
  if (!descripcion || !unidad || !precio.ok || precio.monto.isNegative() || !precioAntes.ok) return null;

  return cambiosEntre([
    { campo: "Descripción", antes: antes.descripcion, despues: descripcion },
    { campo: "Unidad", antes: antes.unidad, despues: unidad },
    { campo: "Precio base", antes: formatearSoles(precioAntes.monto), despues: formatearSoles(precio.monto) },
  ]);
}
