// Partículas que van en minúscula dentro de un nombre ("Juan de la Cruz"),
// salvo que sean la primera palabra.
const PARTICULAS = new Set(["de", "del", "la", "las", "los", "y"]);

function capitalizar(palabra: string): string {
  // También tras guion o apóstrofo: "maría-josé" → "María-José", "o'brien" → "O'Brien".
  return palabra.replace(/(^|[\-'’])(\p{L})/gu, (_, antes: string, letra: string) =>
    antes + letra.toLocaleUpperCase("es-PE"),
  );
}

// Solo para mostrar: en la base el nombre queda tal como se escribió.
export function nombrePropio(texto: string): string {
  return texto
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((palabra, i) => {
      const minuscula = palabra.toLocaleLowerCase("es-PE");
      return i > 0 && PARTICULAS.has(minuscula) ? minuscula : capitalizar(minuscula);
    })
    .join(" ");
}
