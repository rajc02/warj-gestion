import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

const alias = { "@": fileURLToPath(new URL("./", import.meta.url)) };

export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: "unitarias",
          environment: "node",
          include: ["**/*.test.ts"],
          exclude: ["node_modules/**", ".next/**", "**/*.integracion.test.ts"],
        },
      },
      {
        // Usan una base de datos real (warj_gestion_test), no la de desarrollo.
        resolve: { alias },
        test: {
          name: "integracion",
          environment: "node",
          include: ["**/*.integracion.test.ts"],
          exclude: ["node_modules/**", ".next/**"],
          globalSetup: ["./tests/preparar-bd.ts"],
          // Comparten la misma base: un archivo a la vez.
          fileParallelism: false,
          testTimeout: 20000,
        },
      },
    ],
  },
});
