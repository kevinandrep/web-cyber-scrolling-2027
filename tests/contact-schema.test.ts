import test from "node:test";
import assert from "node:assert/strict";
import { createContactSchema, contactErrors } from "../src/home/contact-schema.ts";
import { motivos } from "../src/home/content.ts";
import { contactLocations } from "../src/home/contact-content.ts";

const schema = createContactSchema(motivos);
const inquiry = { nombre: "Ana María", correo: "", telefono: "", motivo: "Admisiones", mensaje: "Quisiera información sobre las admisiones." };

test("la consulta acepta correo solo, teléfono solo o ambos y no exige sede", () => {
  for (const contacts of [{ correo: "ana@example.com" }, { telefono: "986 875 500" }, { correo: "ana@example.com", telefono: "+51 986 875 500" }, { telefono: "(064) 233-321" }]) {
    const result = schema.safeParse({ ...inquiry, ...contacts, sede: "Campo eliminado" });
    assert.equal(result.success, true);
    if (result.success) assert.ok(!("sede" in result.data));
  }
});

test("la consulta rechaza ambos contactos vacíos o compuestos solo de espacios", () => {
  for (const contacts of [{ correo: "", telefono: "" }, { correo: "  ", telefono: "   " }]) {
    const result = schema.safeParse({ ...inquiry, ...contacts });
    assert.equal(result.success, false);
    if (!result.success) assert.ok(contactErrors(result.error.issues).contacto);
  }
});

test("cada dato de contacto proporcionado debe ser válido aunque el otro esté correcto", () => {
  for (const contacts of [{ correo: "ana@", telefono: "986875500" }, { correo: "ana@example.com", telefono: "abc12345" }, { correo: "", telefono: "123" }, { correo: "", telefono: "9".repeat(16) }, { correo: "", telefono: "++51986875500" }]) {
    assert.equal(schema.safeParse({ ...inquiry, ...contacts }).success, false);
  }
});

test("nombre, motivo y mensaje se validan y se recortan los espacios exteriores", () => {
  const valid = { ...inquiry, correo: "ana@example.com" };
  for (const values of [{ nombre: " " }, { motivo: "No existe" }, { mensaje: "hola" }, { mensaje: " ".repeat(20) }, { mensaje: "x".repeat(3001) }, { nombre: "x".repeat(101) }]) assert.equal(schema.safeParse({ ...valid, ...values }).success, false);
  const result = schema.parse({ ...valid, nombre: "  Ana María  ", correo: " ana@example.com ", mensaje: "  Consulta sobre admisiones  " });
  assert.equal(result.nombre, "Ana María");
  assert.equal(result.correo, "ana@example.com");
  assert.equal(result.mensaje, "Consulta sobre admisiones");
});

test("las direcciones provisionales de atención presencial usan solo calle y número 555", () => {
  assert.equal(contactLocations.length, 4);
  for (const { address } of contactLocations) {
    assert.match(address, /^(Av\.|Jr\.) .+ 555$/);
    assert.ok(!address.includes(","));
  }
});
