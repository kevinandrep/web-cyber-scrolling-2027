import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { hymnAuthor, institutionAssets, institutionHistory, institutionHymn, institutionIllustrations } from "../src/home/institucion-content.ts";

test("la reseña conserva el inicio de labores y el aniversario institucional", () => {
  assert.match(institutionHistory.beginning, /2013/);
  assert.match(institutionHistory.beginning, /27 de octubre/);
  assert.ok(institutionHistory.meaning.some((paragraph) => paragraph.includes("cybernetic")));
  assert.ok(institutionHistory.meaning.some((paragraph) => paragraph.includes("kybernetes")));
});

test("el himno conserva ambas estrofas, el coro y la autoría", () => {
  assert.deepEqual(institutionHymn.map(({ title }) => title), ["Primera estrofa", "Coro", "Segunda estrofa"]);
  assert.equal(institutionHymn.flatMap(({ lines }) => lines).length, 12);
  assert.equal(hymnAuthor, "Ps. Cornelio Castro");
  assert.match(institutionHymn[1].lines.join(" "), /Adelante familia CYBER/);
});

test("el audio del himno y la foto grupal están disponibles localmente", () => {
  assert.ok(existsSync("public" + institutionAssets.audio));
  assert.ok(existsSync("public" + institutionAssets.photo));
});

test("cada apartado tiene su ilustración local sin sustituir la foto real de la comunidad", () => {
  assert.deepEqual(Object.keys(institutionIllustrations), ["history", "purpose", "hymn", "documents"]);
  for (const illustration of Object.values(institutionIllustrations)) {
    assert.ok(existsSync("public" + illustration.src));
    assert.ok(illustration.src.startsWith("/institucion/"));
    assert.ok(illustration.alt.length > 0);
  }
  assert.equal(institutionAssets.photo, "/institucion/foto-grupal.webp");
});
