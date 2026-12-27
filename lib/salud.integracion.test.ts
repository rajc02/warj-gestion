import { afterAll, describe, expect, it } from "vitest";
import { crearDbPrueba } from "../tests/ayudas-bd";
import { baseResponde } from "./salud";

const db = crearDbPrueba();
afterAll(() => db.$disconnect());

describe("baseResponde con la base real", () => {
  it("true con la base de pruebas levantada", async () => {
    expect(await baseResponde(db)).toBe(true);
  });
});
