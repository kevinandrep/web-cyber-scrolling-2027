import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { landscapePhoneQuery, mobileQuery } from "../src/lib/responsive-policy.ts";

function matches(query: string, width: number, height: number, coarse: boolean, hover: boolean) {
  return query.split(",").some((clause) => {
    const features = Array.from(clause.matchAll(/\(([\w-]+): ([\w-]+)\)/g));
    return features.every(([, key, value]) => {
      switch (key) {
        case "max-width": return width <= Number.parseInt(value);
        case "max-height": return height <= Number.parseInt(value);
        case "orientation": return value === "landscape" ? width > height : height >= width;
        case "pointer": return value === (coarse ? "coarse" : "fine");
        case "hover": return value === (hover ? "hover" : "none");
        default: assert.fail(`Unsupported media feature ${key}`);
      }
    });
  });
}

test("el modo móvil incluye teléfonos horizontales y excluye ultrawide, laptops táctiles con puntero fino y tablets altas", () => {
  const cases = [
    [390, 844, true, false, true],
    [844, 390, true, false, true],
    [932, 430, true, false, true],
    [1100, 500, true, false, true],
    [1110, 500, true, false, false],
    [1024, 500, false, true, false],
    [1024, 768, true, false, false],
    [1366, 768, false, true, false],
    [3440, 1440, false, true, false],
    [3840, 1080, true, false, false],
  ] as const;
  for (const [width, height, coarse, hover, expected] of cases) {
    assert.equal(matches(mobileQuery, width, height, coarse, hover), expected, `${width}×${height}, coarse=${coarse}, hover=${hover}`);
  }
});

test("los contenedores, títulos e indicador usan en CSS el mismo criterio horizontal que GSAP y la mascota", () => {
  for (const file of [
    "src/app/site.module.css", "src/home/recorrido.module.css", "src/home/talleres.module.css",
    "src/home/complejo.module.css", "src/home/institucion.module.css", "src/home/contacto.module.css",
    "src/components/section-marker.module.css", "src/components/mobile-scroll-hint.module.css",
  ]) assert.ok(readFileSync(file, "utf8").includes(landscapePhoneQuery), file);
});
