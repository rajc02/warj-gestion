import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../app/generated/prisma/client";
import { ErrorInstalacion, instalar } from "../lib/instalacion";

// Pide la contraseña sin mostrarla en pantalla.
function pedirContrasena(pregunta: string): Promise<string> {
  return new Promise((resolver, rechazar) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) {
      rechazar(new ErrorInstalacion("Sin terminal interactiva: define WARJ_CONTRASENA."));
      return;
    }
    stdout.write(pregunta);
    let texto = "";
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    const alRecibir = (tecla: string) => {
      for (const c of tecla) {
        if (c === "\u0003") {
          stdin.setRawMode(false);
          stdout.write("\n");
          process.exit(130);
        } else if (c === "\r" || c === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", alRecibir);
          stdout.write("\n");
          resolver(texto);
          return;
        } else if (c === "\u007f" || c === "\b") {
          texto = texto.slice(0, -1);
        } else {
          texto += c;
        }
      }
    };
    stdin.on("data", alRecibir);
  });
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new ErrorInstalacion("Falta DATABASE_URL (revisa tu .env).");

  const destino = new URL(url);
  console.log(`Base de datos: ${destino.hostname}:${destino.port || "5432"}${destino.pathname}`);

  const pregunta = createInterface({ input: process.stdin, output: process.stdout });
  const ruc = process.env.WARJ_RUC ?? (await pregunta.question("RUC de la empresa (usuario de acceso): "));
  const nombre = process.env.WARJ_NOMBRE ?? (await pregunta.question("Nombre del usuario: "));
  pregunta.close();

  let contrasena = process.env.WARJ_CONTRASENA;
  if (!contrasena) {
    contrasena = await pedirContrasena("Contraseña (mínimo 10 caracteres): ");
    const repetida = await pedirContrasena("Repite la contraseña: ");
    if (contrasena !== repetida) throw new ErrorInstalacion("Las contraseñas no coinciden.");
  }

  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    const r = await instalar(db, { ruc, nombre, contrasena });
    console.log(`Listo: usuario creado, datos de empresa y ${r.cuentas} cuentas con saldo en cero.`);
    console.log("Entra con tu RUC y contraseña, y completa los datos en Ajustes.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof ErrorInstalacion ? `Error: ${error.message}` : error);
  process.exit(1);
});
