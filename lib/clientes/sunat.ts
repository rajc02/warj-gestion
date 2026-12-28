// Aviso cuando SUNAT no tiene al RUC como ACTIVO y HABIDO. No impide guardarlo.
export function avisoDeSunat(estado: string, condicion: string): string | null {
  const e = estado.trim().toUpperCase();
  const c = condicion.trim().toUpperCase();
  const problemas: string[] = [];
  if (e && e !== "ACTIVO") problemas.push(e);
  if (c && c !== "HABIDO") problemas.push(c);
  if (problemas.length === 0) return null;
  return `SUNAT lo registra como ${problemas.join(" y ")}. Puedes guardarlo igual.`;
}

// "ACTIVO · HABIDO", o null si no hay datos (DNI o datos escritos a mano).
export function textoDeSunat(estado: string, condicion: string): string | null {
  const partes = [estado.trim(), condicion.trim()].filter(Boolean);
  return partes.length ? partes.join(" · ") : null;
}
