import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { heroMedia } from "../src/home/hero-media.ts";

test("el hero utiliza el video WebM local y conserva una imagen de respaldo", () => {
  assert.equal(heroMedia.video, "/hero/video-hero.webm");
  const video = readFileSync("public" + heroMedia.video);
  assert.deepEqual([...video.subarray(0, 4)], [0x1a, 0x45, 0xdf, 0xa3]);
  assert.ok(existsSync("public" + heroMedia.poster));
});

test("el hero dispone de un MP4 móvil más ligero y conserva el vídeo original para escritorio", () => {
  const mobile = readFileSync("public" + heroMedia.mobileVideo);
  const desktop = readFileSync("public" + heroMedia.video);
  assert.equal(mobile.subarray(4, 8).toString(), "ftyp");
  assert.ok(mobile.length < desktop.length / 2);
});
