import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { crearDbPrueba, limpiarBd } from "../../tests/ayudas-bd";

const db = crearDbPrueba();
beforeEach(() => limpiarBd(db));
afterAll(() => db.$disconnect());

const cliente = (extra: Record<string, unknown> = {}) =>
  db.cliente.create({ data: { tipoDoc: "ruc", numeroDoc: "20556171123", nombre: "WARJ", ...extra } as never });

// Estas reglas viven en la base: valen aunque la aplicación se equivoque.
describe("reglas de la base para clientes", () => {
  it("guarda un RUC y un DNI válidos, con valores por defecto", async () => {
    const c = await cliente();
    expect(c).toMatchObject({ contacto: "", estadoSunat: "", agenteRetencion: false, activo: true });
    await cliente({ tipoDoc: "dni", numeroDoc: "45781236" });
    expect(await db.cliente.count()).toBe(2);
  });

  it("el documento es único", async () => {
    await cliente();
    await expect(cliente({ nombre: "Otro" })).rejects.toMatchObject({ code: "P2002" });
  });

  it("rechaza documentos con largo o caracteres que no corresponden al tipo", async () => {
    await expect(cliente({ numeroDoc: "2055617112" })).rejects.toThrow(); // RUC de 10
    await expect(cliente({ tipoDoc: "dni", numeroDoc: "20556171123" })).rejects.toThrow(); // DNI de 11
    await expect(cliente({ tipoDoc: "dni", numeroDoc: "4578123a" })).rejects.toThrow();
    await expect(cliente({ numeroDoc: "2055617112x" })).rejects.toThrow();
  });

  it("el estado de SUNAT solo puede existir en un RUC", async () => {
    await expect(cliente({ tipoDoc: "dni", numeroDoc: "45781236", estadoSunat: "ACTIVO" })).rejects.toThrow();
    await expect(cliente({ estadoSunat: "ACTIVO", condicionSunat: "HABIDO" })).resolves.toBeTruthy();
  });

  it("el nombre no puede estar en blanco", async () => {
    await expect(cliente({ nombre: "   " })).rejects.toThrow();
  });

  it("un cliente tiene como máximo una dirección principal y una fiscal", async () => {
    const c = await cliente();
    const dir = (tipo: "fiscal" | "obra" | "otra", principal: boolean, direccion = "AV. X 1") =>
      db.direccionCliente.create({ data: { clienteId: c.id, direccion, tipo, principal } });
    await dir("fiscal", true);
    await dir("obra", false);
    await dir("obra", false, "AV. Y 2"); // varias de obra sí
    await expect(dir("otra", true)).rejects.toMatchObject({ code: "P2002" }); // segunda principal
    await expect(dir("fiscal", false)).rejects.toMatchObject({ code: "P2002" }); // segunda fiscal
    // Otro cliente tiene sus propias
    const otro = await cliente({ numeroDoc: "20100070970" });
    await expect(db.direccionCliente.create({ data: { clienteId: otro.id, direccion: "Z", tipo: "fiscal", principal: true } })).resolves.toBeTruthy();
  });

  it("una dirección no puede estar en blanco", async () => {
    const c = await cliente();
    await expect(db.direccionCliente.create({ data: { clienteId: c.id, direccion: " ", tipo: "obra" } })).rejects.toThrow();
  });

  it("al borrar un cliente se borran sus direcciones", async () => {
    const c = await cliente();
    await db.direccionCliente.create({ data: { clienteId: c.id, direccion: "AV. X 1", tipo: "fiscal", principal: true } });
    await db.cliente.delete({ where: { id: c.id } });
    expect(await db.direccionCliente.count()).toBe(0);
  });
});
