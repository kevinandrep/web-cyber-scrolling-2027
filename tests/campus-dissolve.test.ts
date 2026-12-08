import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { addCampusDissolveTransition, campusDissolve, createCampusDissolveRenderer, type DissolveQuality } from "../src/home/campus-dissolve.ts";

test("el atomizado oculta el inicio y revela la imagen completa al terminar", () => {
  assert.equal(campusDissolve(0), "inset(50%)");
  assert.equal(campusDissolve(1), "inset(0%)");
});

test("el detalle se adapta entre giros completos sin cambiar partículas a mitad del scroll o al invertirlo", () => {
  let quality: DissolveQuality = "balanced";
  const render = createCampusDissolveRenderer(() => quality);
  assert.equal(render(0.4), campusDissolve(0.4, "balanced"));
  quality = "light";
  assert.equal(render(0.6), campusDissolve(0.6, "balanced"));
  assert.equal(render(0.4), campusDissolve(0.4, "balanced"));
  render(1);
  assert.equal(render(0.4), campusDissolve(0.4, "light"));
  render(0);
  quality = "balanced";
  assert.equal(render(0.4), campusDissolve(0.4, "balanced"));
});

test("las máscaras tienen una complejidad acotada en ambas calidades y conservan la diagonal", () => {
  for (const quality of ["balanced", "light"] as const) {
    let maximum = 0;
    for (let step = 0; step <= 1000; step++) {
      const mask = campusDissolve(step / 1000, quality);
      maximum = Math.max(maximum, mask.length);
      assert.ok(!mask.includes("NaN") && !mask.includes("undefined"));
    }
    assert.ok(maximum < (quality === "balanced" ? 20000 : 10000), `${quality}: ${maximum}`);
    const first = [...campusDissolve(0.12, quality).matchAll(/([\d.]+)% ([\d.]+)%/g)];
    assert.ok(first.length > 1 && first.every(([, x, y]) => Number(x) < 40 && Number(y) < 40));
  }
});

test("GSAP oculta fotos ya cubiertas, restaura ambas al retroceder y no repinta una máscara sin cambios", () => {
  const require = createRequire(import.meta.url);
  const gsap = require("gsap").gsap;
  const previous = { autoAlpha: 1, style: { clipPath: "inset(0%)" } };
  let writes = 0;
  let mask = "inset(50%)";
  const incoming = { autoAlpha: 0, style: { get clipPath() { return mask; }, set clipPath(value) { mask = value; writes++; } } };
  const timeline = gsap.timeline({ paused: true });
  addCampusDissolveTransition(timeline, incoming as unknown as HTMLElement, previous as unknown as HTMLElement, 1, 1.35, () => "balanced");
  timeline.to({}, { duration: 1 }, 2.35);
  timeline.time(0.5);
  assert.equal(incoming.autoAlpha, 0);
  timeline.time(1.675);
  assert.equal(incoming.autoAlpha, 1);
  assert.equal(previous.autoAlpha, 1);
  const middle = mask;
  const count = writes;
  timeline.time(1.675);
  assert.equal(writes, count);
  timeline.time(2.5);
  assert.equal(previous.autoAlpha, 0);
  assert.equal(mask, "inset(0%)");
  timeline.time(1.675);
  assert.equal(previous.autoAlpha, 1);
  assert.equal(mask, middle);
  timeline.time(0);
  assert.equal(incoming.autoAlpha, 0);
  assert.equal(previous.autoAlpha, 1);
  timeline.kill();
  gsap.ticker.sleep();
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
