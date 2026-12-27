import { cambiosEntre, type Cambio } from "@/lib/cambios";
import { formatearSoles, leerMonto } from "@/lib/dinero";
import { formatearFecha, leerFechaIso } from "@/lib/fechas";

type DatosCuentaTexto = {
  nombre: string;
  tipo: string;
  saldoInicial: string; // "1250.50"
  fechaSaldoInicial: string; // "aaaa-mm-dd"
};

const TIPOS: Record<string, string> = { banco: "Banco", caja: "Caja" };

// Arma el "antes → después" que se muestra antes de guardar una edición.
// Devuelve null si algo no es válido: en ese caso se envía igual y el servidor
// explica el error campo por campo, sin duplicar aquí las reglas.
export function cambiosDeCuenta(antes: DatosCuentaTexto, despues: DatosCuentaTexto): Cambio[] | null {
  const nombre = despues.nombre.trim();
  const saldo = leerMonto(despues.saldoInicial);
  const fecha = leerFechaIso(despues.fechaSaldoInicial);
  const fechaAntes = leerFechaIso(antes.fechaSaldoInicial);
  const saldoAntes = leerMonto(antes.saldoInicial);
  if (!nombre || !(despues.tipo in TIPOS) || !saldo.ok || !fecha || !fechaAntes || !saldoAntes.ok) return null;

  return cambiosEntre([
    { campo: "Nombre", antes: antes.nombre, despues: nombre },
    { campo: "Tipo", antes: TIPOS[antes.tipo], despues: TIPOS[despues.tipo] },
    { campo: "Saldo inicial", antes: formatearSoles(saldoAntes.monto), despues: formatearSoles(saldo.monto) },
    { campo: "Fecha del saldo inicial", antes: formatearFecha(fechaAntes), despues: formatearFecha(fecha) },
  ]);
}
