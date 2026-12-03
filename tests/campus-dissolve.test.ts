import test from "node:test";
import assert from "node:assert/strict";
import { campusDissolve } from "../src/home/campus-dissolve.ts";

test("el atomizado oculta el inicio y revela la imagen completa al terminar", () => {
  assert.equal(campusDissolve(0), "inset(50%)");
  assert.equal(campusDissolve(1), "inset(0%)");
});

test("el atomizado conserva sus fragmentos al invertir el scroll", () => {
  const middle = campusDissolve(0.5);
  campusDissolve(0.9);
  assert.equal(campusDissolve(0.5), middle);
  assert.ok(middle.startsWith("polygon(nonzero, "));
  assert.ok(!middle.includes("NaN"));
});

test("las primeras particulas aparecen en la esquina superior izquierda", () => {
  const coordinates = [...campusDissolve(0.12).matchAll(/([\d.]+)% ([\d.]+)%/g)];
  assert.ok(coordinates.length > 1);
  assert.ok(coordinates.every(([, x, y]) => Number(x) < 40 && Number(y) < 40));
});

test("el recorrido produce recortes validos incluso con pasos de scroll pequenos", () => {
  for (let step = 0; step <= 1000; step++) {
    const mask = campusDissolve(step / 1000);
    assert.ok(!mask.includes("NaN") && !mask.includes("undefined"));
    assert.ok(mask.startsWith("inset(") || mask.startsWith("polygon(nonzero, "));
  }
});
