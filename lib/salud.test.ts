import { describe, expect, it } from "vitest";
import { baseResponde } from "./salud";

const consulta = (f: () => Promise<unknown>) => ({ $queryRaw: f });

describe("baseResponde", () => {
  it("true si la base contesta", async () => {
    expect(await baseResponde(consulta(async () => [{ "?column?": 1 }]))).toBe(true);
  });

  it("false si la consulta falla", async () => {
    expect(await baseResponde(consulta(async () => { throw new Error("password authentication failed"); }))).toBe(false);
  });

  it("false si la base no contesta a tiempo", async () => {
    expect(await baseResponde(consulta(() => new Promise(() => {})), 50)).toBe(false);
  });
});
