// Pone mayúscula inicial en cada palabra, también tras guion o apóstrofo
// ("maría-josé" → "María-José"). Es solo para mostrar: en la base el nombre
// queda tal como se escribió.
export function nombrePropio(texto: string): string {
  return texto
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("es-PE")
    .replace(/(^|[\s\-'’])(\p{L})/gu, (_, antes: string, letra: string) =>
      antes + letra.toLocaleUpperCase("es-PE"),
    );
}
