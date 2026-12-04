import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { robotPoses } from "../src/home/robot-poses.ts";

test("las cuatro poses del robot son PNG con canal alfa y dimensiones correctas", () => {
  assert.deepEqual(Object.keys(robotPoses), ["saludando", "senalando", "sentado", "presentando"]);
  for (const image of Object.values(robotPoses)) {
    const png = readFileSync("public" + image.src);
    assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.equal(png.readUInt32BE(16), image.width);
    assert.equal(png.readUInt32BE(20), image.height);
    assert.equal(png[25], 6, "La imagen debe tener un canal alfa RGBA");
  }
});

test("las variantes conservan el archivo original como referencia independiente", () => {
  assert.ok(existsSync("public/robot/robot-cyber.png"));
  assert.equal(new Set(Object.values(robotPoses).map(({ src }) => src)).size, 4);
  assert.ok(Object.values(robotPoses).every(({ src }) => src.startsWith("/robot/") && !src.endsWith("/robot-cyber.png")));
});
