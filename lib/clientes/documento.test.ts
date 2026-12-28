import { describe, expect, it } from "vitest";
import { claveDeBusqueda, iniciales, leerDocumento } from "./documento";

describe("leerDocumento", () => {
  it("8 dígitos es un DNI", () => {
    expect(leerDocumento("45781236")).toEqual({ ok: true, tipo: "dni", numero: "45781236" });
  });

  it("11 dígitos con verificador correcto es un RUC; quita espacios y guiones", () => {
    expect(leerDocumento("20556171123")).toEqual({ ok: true, tipo: "ruc", numero: "20556171123" });
    expect(leerDocumento(" 20556171123 ")).toMatchObject({ ok: true, tipo: "ruc" });
    expect(leerDocumento("2055-6171-123")).toMatchObject({ ok: true, tipo: "ruc" });
  });

  it("un RUC con el verificador mal se rechaza y lo explica", () => {
    const r = leerDocumento("20556171124");
    expect(r).toMatchObject({ ok: false });
    if (!r.ok) expect(r.mensaje).toContain("dígito verificador");
  });

  it("rechaza vacío, letras y largos que no son DNI ni RUC", () => {
    for (const t of ["", "  ", "abc", "4578123a", "1234567", "123456789", "1234567890", "123456789012", "20556171123x"]) {
      expect(leerDocumento(t), t).toMatchObject({ ok: false });
    }
  });

  it("un RUC con prefijo que no existe se rechaza", () => {
    expect(leerDocumento("30556171123")).toMatchObject({ ok: false });
  });
});

describe("iniciales", () => {
  it("toma las dos primeras palabras con significado", () => {
    expect(iniciales("Minera Cerro Azul S.A.C.")).toBe("MC");
    expect(iniciales("Quispe Mamani Juan Carlos")).toBe("QM");
    expect(iniciales("Constructora Los Andes del Norte S.A.C.")).toBe("CA");
    expect(iniciales("Inversiones Metálicas San Gabriel E.I.R.L.")).toBe("IM");
  });

  it("ignora tildes y signos, y sirve con una sola palabra", () => {
    expect(iniciales("Ñandú Hnos")).toBe("ÑH"); // conserva la Ñ
    expect(iniciales("  Álvarez  ")).toBe("Á");
    expect(iniciales("(Taller) \"Sur\"")).toBe("TS");
  });

  it("si todo son formas legales o partículas, usa lo que haya", () => {
    expect(iniciales("S.A.C.")).toBe("S");
    expect(iniciales("")).toBe("?");
  });
});

describe("claveDeBusqueda", () => {
  it("ignora mayúsculas y tildes", () => {
    expect(claveDeBusqueda("  JUNÍN Ñandú ")).toBe("junin nandu");
  });
});
