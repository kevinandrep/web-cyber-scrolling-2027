import test from "node:test";
import assert from "node:assert/strict";
import { institutionMaskImage, institutionMasks, institutionIconGradients } from "../src/home/institucion-visuals.ts";

test("cada ilustración institucional tiene una máscara vectorial distinta que escala con la imagen", () => {
  assert.deepEqual(Object.keys(institutionMasks), ["history", "purpose", "hymn", "documents"]);
  assert.equal(new Set(Object.values(institutionMasks).map(({ path }) => path)).size, 4);
  for (const name of Object.keys(institutionMasks) as (keyof typeof institutionMasks)[]) {
    const mask = institutionMaskImage(name);
    assert.ok(mask.startsWith('url("data:image/svg+xml,'));
    const svg = decodeURIComponent(mask.slice('url("data:image/svg+xml,'.length, -2));
    assert.ok(svg.includes('viewBox="0 0 1000 760"'));
    assert.ok(svg.includes('preserveAspectRatio="none"'));
    assert.ok(svg.includes(institutionMasks[name].path));
  }
});

test("todos los iconos institucionales tienen un degradado de tres colores", () => {
  assert.equal(Object.keys(institutionIconGradients).length, 5);
  for (const colors of Object.values(institutionIconGradients)) {
    assert.equal(colors.length, 3);
    assert.ok(colors.every((color) => /^#[a-f0-9]{6}$/i.test(color)));
  }
});
