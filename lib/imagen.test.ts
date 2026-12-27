import { describe, expect, it } from "vitest";
import { MAX_IMAGEN_BYTES, validarImagen } from "./imagen";

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const JPG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]);
const texto = new TextEncoder().encode("hola, no soy una imagen");

describe("validarImagen", () => {
  it("acepta PNG y JPG y dice cuál es", () => {
    expect(validarImagen(PNG.length, PNG)).toEqual({ ok: true, mime: "image/png" });
    expect(validarImagen(JPG.length, JPG)).toEqual({ ok: true, mime: "image/jpeg" });
  });

  it("acepta exactamente 1 MB y rechaza un byte más", () => {
    expect(validarImagen(MAX_IMAGEN_BYTES, PNG).ok).toBe(true);
    expect(validarImagen(MAX_IMAGEN_BYTES + 1, PNG)).toEqual({ ok: false, mensaje: "La imagen pesa más de 1 MB." });
  });

  it("rechaza lo que no es PNG ni JPG con un mensaje claro", () => {
    expect(validarImagen(texto.length, texto)).toEqual({ ok: false, mensaje: "Solo se aceptan imágenes PNG o JPG." });
    expect(validarImagen(6, new TextEncoder().encode("GIF89a")).ok).toBe(false);
  });

  it("rechaza un archivo vacío", () => {
    expect(validarImagen(0, new Uint8Array(0))).toEqual({ ok: false, mensaje: "El archivo está vacío." });
  });

  it("el tamaño se revisa antes que el tipo", () => {
    expect(validarImagen(MAX_IMAGEN_BYTES + 1, texto)).toMatchObject({ mensaje: "La imagen pesa más de 1 MB." });
  });
});
