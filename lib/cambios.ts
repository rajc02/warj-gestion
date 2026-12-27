export type Cambio = { campo: string; antes: string; despues: string };

// Deja solo los campos cuyo valor cambió, para mostrar "antes → después".
export function cambiosEntre(campos: readonly Cambio[]): Cambio[] {
  return campos.filter((c) => c.antes !== c.despues);
}
