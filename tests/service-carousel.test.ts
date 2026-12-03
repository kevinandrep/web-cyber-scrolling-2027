import test from "node:test";
import assert from "node:assert/strict";
import { servicePrismPose } from "../src/home/service-carousel.ts";

test("ninguna cara del prisma se acerca mas a la camara que la tarjeta frontal", () => {
  for (const width of [320, 600, 1200]) {
    for (let step = 0; step <= 500; step++) {
      for (let index = 0; index < 6; index++) {
        const pose = servicePrismPose(index, step / 100, width, 6);
        assert.equal(pose.scale, 1);
        assert.ok(pose.z <= 0);
        assert.ok(1600 / (1600 - pose.z) <= 1);
        assert.ok(Number.isFinite(pose.x));
      }
    }
  }
});

test("cada servicio ocupa el frente a tamano real al completar su giro", () => {
  for (let active = 0; active < 6; active++) {
    const pose = servicePrismPose(active, active, 600, 6);
    assert.equal(pose.rotationY, 0);
    assert.equal(pose.z, 0);
    assert.equal(pose.x, 0);
    assert.equal(pose.opacity, 1);
    assert.equal(servicePrismPose((active + 3) % 6, active, 600, 6).opacity, 0);
  }
});

test("las caras contiguas forman un hexagono continuo en lugar de tarjetas separadas", () => {
  const width = 600;
  const right = servicePrismPose(1, 0, width, 6);
  const radians = right.rotationY * Math.PI / 180;
  assert.ok(Math.abs(right.x - width / 2 * Math.cos(radians) - width / 2) < 1e-9);
  assert.ok(Math.abs(right.z + width / 2 * Math.sin(radians)) < 1e-9);
  const middle = servicePrismPose(1, 0.5, width, 6);
  assert.ok(middle.rotationY > 0 && middle.rotationY < 60);
});
