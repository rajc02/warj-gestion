import { claveDeBusqueda } from "./documento";

type Filtrable = { nombre: string; numeroDoc: string; activo: boolean };

// Búsqueda de la lista: por nombre (sin tildes ni mayúsculas) o por parte del documento.
export function filtrarClientes<T extends Filtrable>(
  clientes: readonly T[],
  busqueda: string,
  verInactivos: boolean,
): T[] {
  const clave = claveDeBusqueda(busqueda);
  const soloDigitos = clave.replace(/[\s-]/g, "");
  return clientes.filter((c) => {
    if (!c.activo && !verInactivos) return false;
    if (clave === "") return true;
    if (claveDeBusqueda(c.nombre).includes(clave)) return true;
    return /^\d+$/.test(soloDigitos) && c.numeroDoc.includes(soloDigitos);
  });
}
