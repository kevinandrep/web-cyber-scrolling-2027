import test from "node:test";
import assert from "node:assert/strict";
import { workshopDistance, workshopIndex } from "../src/home/workshop-carousel.ts";

test("el carrusel continua al primer taller despues del ultimo en ambas direcciones", () => {
  assert.equal(workshopIndex(10, 10), 0);
  assert.equal(workshopIndex(-1, 10), 9);
  assert.equal(workshopDistance(0, 9.9, 10).toFixed(1), "0.1");
  assert.equal(workshopDistance(9, -0.9, 10).toFixed(1), "-0.1");
});

test("los talleres conservan su posicion al completar cualquier numero de vueltas", () => {
  for (const offset of [-1000.25, -10, 0, 1.2, 987.75]) {
    for (let index = 0; index < 10; index++) {
      assert.ok(Math.abs(workshopDistance(index, offset, 10) - workshopDistance(index, offset + 30, 10)) < 1e-10);
    }
  }
});
