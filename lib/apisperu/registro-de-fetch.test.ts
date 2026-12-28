import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

// La consulta a APIsPERU lleva el token en la dirección: si Next registrara las
// direcciones completas de cada fetch, el token acabaría en los logs.
describe("next.config", () => {
  it("no registra las direcciones completas de los fetch", () => {
    const fetches = nextConfig.logging === false ? false : nextConfig.logging?.fetches;
    expect(fetches === undefined || fetches === false || fetches.fullUrl !== true).toBe(true);
  });
});
