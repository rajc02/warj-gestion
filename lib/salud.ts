// Mínimo que necesita Railway: ¿responde la base? Nunca devuelve el motivo del
// fallo, para no exponer datos de la conexión.
export async function baseResponde(
  db: { $queryRaw: (consulta: TemplateStringsArray) => Promise<unknown> },
  limiteMs = 3000,
): Promise<boolean> {
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      db.$queryRaw`SELECT 1`,
      new Promise((_, rechazar) => {
        temporizador = setTimeout(() => rechazar(new Error("tiempo agotado")), limiteMs);
      }),
    ]);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(temporizador);
  }
}
