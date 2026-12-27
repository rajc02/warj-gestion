// Las fechas sin hora (@db.Date) se guardan a medianoche UTC y se muestran
// con ese mismo día, sin pasar por la zona horaria de nadie.
const FORMATO = /^(\d{4})-(\d{2})-(\d{2})$/;

export function leerFechaIso(texto: string): Date | null {
  const m = FORMATO.exec(texto.trim());
  if (!m) return null;
  const fecha = new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00.000Z`);
  // 2027-02-31 no existe: el constructor lo "corrige" a marzo y aquí se rechaza.
  return Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== texto.trim()
    ? null
    : fecha;
}

export const aFechaIso = (fecha: Date) => fecha.toISOString().slice(0, 10);

// dd/mm/aaaa, como se escribe en Perú.
export function formatearFecha(fecha: Date): string {
  const [anio, mes, dia] = aFechaIso(fecha).split("-");
  return `${dia}/${mes}/${anio}`;
}
