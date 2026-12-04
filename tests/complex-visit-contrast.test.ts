import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

function luminance(hex: string) {
  const rgb = [1, 3, 5].map((offset) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}

test("el teléfono conserva un contraste superior a 7:1 en claro, oscuro y hover", () => {
  const css = readFileSync("src/home/complex-visit-modal.module.css", "utf8");
  const palettes = [...css.matchAll(/--call-background:\s*(#[a-f\d]{6});\s*--call-foreground:\s*(#[a-f\d]{6});\s*--call-hover:\s*(#[a-f\d]{6})/gi)];
  assert.equal(palettes.length, 3, "Explicit light, dark and automatic dark palettes must be present");
  for (const [, background, foreground, hover] of palettes) {
    for (const surface of [background, hover]) {
      const values = [luminance(surface), luminance(foreground)].sort((a, b) => b - a);
      const contrast = (values[0] + 0.05) / (values[1] + 0.05);
      assert.ok(contrast >= 7, `${foreground} on ${surface} has a contrast of ${contrast.toFixed(2)}:1`);
    }
  }
});
