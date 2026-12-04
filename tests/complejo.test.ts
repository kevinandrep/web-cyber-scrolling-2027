import test from "node:test";
import { complexParticles, complexTravelDirection } from "../src/home/complejo-particles.ts";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { complexScenes, complexVisit } from "../src/home/complejo-content.ts";

test("el complejo alterna entre las canchas naturales y la piscina con sus fotos locales", () => {
  assert.deepEqual(complexScenes.map(({ image }) => image), [
    "/complejo/complejo-deportivo.webp", "/complejo/piscina.webp",
  ]);
  for (const { image, alt } of complexScenes) {
    assert.ok(existsSync("public" + image));
    assert.ok(alt.length > 0);
  }
});

test("las canchas y la piscina comparten la misma ventana de horarios y ubicación", () => {
  assert.ok(complexScenes.every(({ venueId }) => venueId === complexVisit.id));
  assert.match(complexScenes[0].description, /grass natural/);
  assert.equal(complexVisit.phone, "912345678");
  assert.equal(complexVisit.poolDays, "Lunes a domingo");
  assert.equal(complexVisit.poolHours, "9:00 a. m. a 7:00 p. m.");
  assert.match(complexVisit.availability, /disponibilidad horaria/);
  assert.match(complexVisit.availability, /academia de natación/);
  assert.equal(complexVisit.address, "Av. Palián N° 1317, Huancayo 12001");
  assert.ok(existsSync("public" + complexVisit.sketch.image));
  assert.ok(existsSync("public" + complexVisit.sketch.original));
});

test("el avance hacia piscina usa agua y el regreso a canchas usa hojas", () => {
  assert.equal(complexTravelDirection(2, 2.001), "pool");
  assert.equal(complexTravelDirection(3, 2.999), "courts");
  assert.equal(complexTravelDirection(2, 2), null);
  assert.equal(complexTravelDirection(2, 1.999999), "courts");
  assert.equal(complexTravelDirection(2, 2.000000001), null);
});

test("las particulas tienen posiciones repetibles dentro de la escena", () => {
  assert.equal(complexParticles.length, 42);
  assert.ok(complexParticles.every(({ left, top, size, delay }) =>
    left >= 0 && left <= 100 && top >= 0 && top <= 100 && size > 0 && delay < 0.4));
  assert.ok(new Set(complexParticles.map(({ left, top }) => `${left},${top}`)).size > 35);
});
