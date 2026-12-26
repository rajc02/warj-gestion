// Se ejecuta al arrancar el servidor para validar las variables de entorno.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./lib/env");
  }
}
