import { io } from "next/cache";
import { SelectorMes } from "@/components/ui/selector-mes";
import { resolverMes } from "@/lib/mes";

// Lee ?mes= de la dirección y, si falta, usa el mes actual de Lima. Depende de
// la dirección y de la hora, así que va dentro de un <Suspense> en la página.
export async function MesDeLaPagina({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  await io();
  return <SelectorMes mes={resolverMes(params.mes, new Date())} />;
}
