import { execSync } from "node:child_process";
import pg from "pg";
import { urlBdPrueba } from "./url-bd-prueba";

// Crea la base de pruebas si no existe y le aplica las migraciones.
export default async function preparar() {
  const url = urlBdPrueba();
  const nombre = new URL(url).pathname.slice(1);

  const admin = new URL(url);
  admin.pathname = "/postgres";
  const cliente = new pg.Client({ connectionString: admin.toString() });
  try {
    await cliente.connect();
  } catch (error) {
    throw new Error(
      "No se pudo conectar a PostgreSQL para las pruebas de integración. " +
        `¿Está corriendo? Prueba con: npm run db:up (${(error as Error).message})`,
    );
  }
  const existe = await cliente.query("SELECT 1 FROM pg_database WHERE datname = $1", [nombre]);
  if (existe.rowCount === 0) {
    await cliente.query(`CREATE DATABASE "${nombre}"`);
  }
  await cliente.end();

  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  });
}
