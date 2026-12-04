import test from "node:test";
import assert from "node:assert/strict";
import { activeDepthScene, depthTransitionDuration, planDepthSequence } from "../src/home/depth-sequence.ts";

test("las escenas consecutivas se superponen durante el zoom sin espacios entre secciones", () => {
  const durations = [1.1, 18, 10, 6, 20];
  const plan = planDepthSequence(durations);
  assert.equal(plan.length, 5);
  assert.equal(plan[0].start, 0);
  for (let index = 1; index < plan.length; index++) {
    assert.ok(Math.abs(plan[index].visibleStart - plan[index - 1].visibleEnd) < 1e-9);
    assert.ok(plan[index].start < plan[index - 1].transition + depthTransitionDuration);
    assert.ok(plan[index].start > plan[index - 1].start + durations[index - 1]);
  }
});

test("solo una escena queda activa en cada punto y el recorrido se puede invertir", () => {
  const plan = planDepthSequence([1, 10, 8, 6, 12]);
  for (let index = 0; index < plan.length; index++) {
    const time = (plan[index].visibleStart + plan[index].visibleEnd) / 2;
    assert.equal(activeDepthScene(time, plan), index);
    assert.equal(activeDepthScene(plan[index].visibleStart, plan), index);
  }
  assert.equal(activeDepthScene(0, plan), 0);
  assert.equal(activeDepthScene(plan.at(-1)!.visibleEnd, plan), 4);
});
