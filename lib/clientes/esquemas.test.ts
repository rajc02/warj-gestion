import { describe, expect, it } from "vitest";
import { cambiosDeCliente, cambiosDeDireccion } from "./clientes-cambios";
import { datosClienteSchema, direccionSchema, nuevoClienteSchema } from "./esquemas";
import { filtrarClientes } from "./filtrar";

const base = { nombre: "Ana", contacto: "", telefono: "", email: "" };

describe("datosClienteSchema", () => {
  it("compacta espacios y acepta teléfonos con formato", () => {
    expect(datosClienteSchema.parse({ nombre: "  Minera   Cerro  Azul ", contacto: " Lic. Ana ", telefono: "(01) 428-9910", email: " a@b.pe " })).toEqual({
      nombre: "Minera Cerro Azul", contacto: "Lic. Ana", telefono: "(01) 428-9910", email: "a@b.pe",
    });
  });

  it("el nombre es obligatorio", () => {
    const r = datosClienteSchema.safeParse({ ...base, nombre: "   " });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toBe("Escribe el nombre o la razón social");
  });

  it("rechaza teléfonos con letras y correos mal escritos; contacto, teléfono y correo son opcionales", () => {
    expect(datosClienteSchema.safeParse({ ...base, telefono: "99x" }).success).toBe(false);
    for (const email of ["a", "a@", "a@b", "@b.pe", "a b@c.pe"]) expect(datosClienteSchema.safeParse({ ...base, email }).success, email).toBe(false);
    expect(datosClienteSchema.safeParse(base).success).toBe(true);
  });

  it("limita los largos", () => {
    expect(datosClienteSchema.safeParse({ ...base, nombre: "x".repeat(201) }).success).toBe(false);
    expect(datosClienteSchema.safeParse({ ...base, contacto: "x".repeat(121) }).success).toBe(false);
  });
});

describe("nuevoClienteSchema", () => {
  const nuevo = { ...base, documento: "20556171123", estadoSunat: "", condicionSunat: "", direccionFiscal: "" };
  it("lee el documento y rechaza uno inválido", () => {
    expect(nuevoClienteSchema.parse(nuevo).documento).toEqual({ tipo: "ruc", numero: "20556171123" });
    expect(nuevoClienteSchema.parse({ ...nuevo, documento: "45781236" }).documento).toEqual({ tipo: "dni", numero: "45781236" });
    const r = nuevoClienteSchema.safeParse({ ...nuevo, documento: "20556171124" });
    expect(r.success).toBe(false);
  });
});

describe("direccionSchema", () => {
  it("pide dirección y tipo válido", () => {
    expect(direccionSchema.safeParse({ direccion: " ", tipo: "obra", principal: false }).success).toBe(false);
    expect(direccionSchema.safeParse({ direccion: "AV 1", tipo: "casa", principal: false }).success).toBe(false);
    expect(direccionSchema.parse({ direccion: " AV  1 ", tipo: "obra", principal: true })).toEqual({ direccion: "AV 1", tipo: "obra", principal: true });
  });
});

describe("cambiosDeCliente", () => {
  const antes = { nombre: "Ana S.A.C.", contacto: "", telefono: "999", email: "" };
  it("solo lo que cambió, con espacios compactados", () => {
    expect(cambiosDeCliente(antes, { ...antes, nombre: "Ana  S.A.C. ", contacto: "Luis", telefono: "999" })).toEqual([
      { campo: "Contacto", antes: "", despues: "Luis" },
    ]);
    expect(cambiosDeCliente(antes, antes)).toEqual([]);
  });
  it("null si algo no es válido", () => {
    expect(cambiosDeCliente(antes, { ...antes, nombre: "" })).toBeNull();
    expect(cambiosDeCliente(antes, { ...antes, email: "mal" })).toBeNull();
  });
});

describe("filtrarClientes", () => {
  const lista = [
    { nombre: "Minera Cerro Azul S.A.C.", numeroDoc: "20609771127", activo: true },
    { nombre: "Quispe Mamani Juan Carlos", numeroDoc: "45781236", activo: true },
    { nombre: "Ñandú Construcciones", numeroDoc: "20512345678", activo: false },
  ];
  it("busca por nombre sin importar tildes ni mayúsculas", () => {
    expect(filtrarClientes(lista, "CERRO", false).map((c) => c.numeroDoc)).toEqual(["20609771127"]);
    expect(filtrarClientes(lista, "nandu", true).map((c) => c.numeroDoc)).toEqual(["20512345678"]);
  });
  it("busca por parte del documento", () => {
    expect(filtrarClientes(lista, "4578", false)).toHaveLength(1);
    expect(filtrarClientes(lista, "2060 9771", false)).toHaveLength(1);
    expect(filtrarClientes(lista, "99999", true)).toHaveLength(0);
  });
  it("oculta inactivos salvo que se pidan; vacío devuelve todo lo visible", () => {
    expect(filtrarClientes(lista, "", false)).toHaveLength(2);
    expect(filtrarClientes(lista, "  ", true)).toHaveLength(3);
  });
});

describe("cambiosDeDireccion", () => {
  const antes = { direccion: "AV. X 1", tipo: "obra", principal: false };
  it("describe lo que cambió con nombres legibles", () => {
    expect(cambiosDeDireccion(antes, { direccion: "AV.  X 1 ", tipo: "otra", principal: true })).toEqual([
      { campo: "Tipo", antes: "Obra", despues: "Otra" },
      { campo: "Principal", antes: "No", despues: "Sí" },
    ]);
    expect(cambiosDeDireccion(antes, antes)).toEqual([]);
  });
  it("null si no es válida", () => {
    expect(cambiosDeDireccion(antes, { ...antes, direccion: " " })).toBeNull();
    expect(cambiosDeDireccion(antes, { ...antes, tipo: "casa" })).toBeNull();
  });
});
