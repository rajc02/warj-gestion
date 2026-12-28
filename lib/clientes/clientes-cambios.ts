import { cambiosEntre, type Cambio } from "@/lib/cambios";
import { datosClienteSchema } from "./esquemas";

type Texto = { nombre: string; contacto: string; telefono: string; email: string };

// El "antes → después" de editar un cliente. Devuelve null si lo escrito no es
// válido: se envía igual y el servidor explica cada error.
export function cambiosDeCliente(antes: Texto, despues: Texto): Cambio[] | null {
  const r = datosClienteSchema.safeParse(despues);
  if (!r.success) return null;
  const v = r.data;
  const vacio = (t: string) => t;
  return cambiosEntre([
    { campo: "Nombre o razón social", antes: antes.nombre, despues: v.nombre },
    { campo: "Contacto", antes: vacio(antes.contacto), despues: v.contacto },
    { campo: "Teléfono", antes: vacio(antes.telefono), despues: v.telefono },
    { campo: "Correo", antes: vacio(antes.email), despues: v.email },
  ]);
}
