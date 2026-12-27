import "dotenv/config";

const URL_LOCAL = "postgresql://warj:warj_local@localhost:5432/warj_gestion?schema=public";

// La base de pruebas es otra base en el mismo servidor, para no tocar
// los datos de desarrollo. Siempre termina en "_test".
export function urlBdPrueba(): string {
  const explicita = process.env.TEST_DATABASE_URL;
  const url = new URL(explicita ?? process.env.DATABASE_URL ?? URL_LOCAL);
  if (!explicita) {
    url.pathname = `${url.pathname.replace(/_test$/, "")}_test`;
  }
  if (!url.pathname.endsWith("_test")) {
    throw new Error("La base de pruebas debe terminar en _test");
  }
  return url.toString();
}
