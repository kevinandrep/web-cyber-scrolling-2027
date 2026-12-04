import test from "node:test";
import assert from "node:assert/strict";
import { mobileServiceDetails } from "../src/home/service-mobile-content.ts";
import { servicios } from "../src/home/content.ts";

test("las seis tarjetas móviles amplían cada servicio con los datos institucionales proporcionados", () => {
  assert.equal(mobileServiceDetails.length, servicios.length);
  for (const detail of mobileServiceDetails) {
    assert.ok(detail.description.length > 60);
    assert.ok(detail.features.length >= 2);
  }
  const text = mobileServiceDetails.map(({ description, features }) => [description, ...features].join(" "));
  assert.match(text[0], /65 pulgadas/);
  assert.match(text[0], /pizarra táctil interactiva/);
  assert.match(text[0], /cómputo actualizados/);
  assert.match(text[1], /audio y video/);
  assert.match(text[1], /tres locales de Educación Básica Regular/);
  assert.match(text[2], /ingreso a la universidad/);
  assert.match(text[2], /locales, regionales y nacionales/);
  assert.match(text[3], /Sieweb/);
  assert.match(text[3], /Google Workspace for Education/);
  assert.match(text[4], /psicólogos y pastores cristianos/);
  assert.match(text[5], /nuestros docentes/);
  assert.match(text[5], /Currículo Nacional/);
});
