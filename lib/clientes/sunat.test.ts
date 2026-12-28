import { describe, expect, it } from "vitest";
import { avisoDeSunat, textoDeSunat } from "./sunat";

describe("avisoDeSunat", () => {
  it("sin aviso si está ACTIVO y HABIDO, o si no hay datos", () => {
    expect(avisoDeSunat("ACTIVO", "HABIDO")).toBeNull();
    expect(avisoDeSunat("activo", " habido ")).toBeNull();
    expect(avisoDeSunat("", "")).toBeNull();
  });
  it("avisa de lo que no está bien, con permiso para guardar", () => {
    expect(avisoDeSunat("ACTIVO", "NO HABIDO")).toBe("SUNAT lo registra como NO HABIDO. Puedes guardarlo igual.");
    expect(avisoDeSunat("BAJA DE OFICIO", "HABIDO")).toContain("BAJA DE OFICIO");
    expect(avisoDeSunat("SUSPENSION TEMPORAL", "NO HABIDO")).toBe("SUNAT lo registra como SUSPENSION TEMPORAL y NO HABIDO. Puedes guardarlo igual.");
  });
});

describe("textoDeSunat", () => {
  it("une estado y condición, o nada", () => {
    expect(textoDeSunat("ACTIVO", "HABIDO")).toBe("ACTIVO · HABIDO");
    expect(textoDeSunat("ACTIVO", "")).toBe("ACTIVO");
    expect(textoDeSunat("", "")).toBeNull();
  });
});
