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
