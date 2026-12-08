import test from "node:test";
import assert from "node:assert/strict";
import { activeDepthScene, depthTransitionDuration, planDepthSequence } from "../src/home/depth-sequence.ts";
import * as planning from "../src/home/depth-sequence.ts";
import * as activity from "../src/home/scene-activity.ts";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import ts from "typescript";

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

test("el recorrido de escritorio libera los filtros durante la lectura y conserva el cruce completo en ambos sentidos", () => {
  const require = createRequire(import.meta.url);
  const real = require("gsap").gsap;
  const elements = [0, 1, 2].map(() => {
    const attributes = new Map<string, string>();
    return {
      autoAlpha: 1, scale: 1, filter: "blur(0px)", transformOrigin: "", zIndex: 0, inert: false,
      getAttribute: (key: string) => attributes.get(key) ?? null,
      setAttribute: (key: string, value: string) => { attributes.set(key, value); },
      removeAttribute: (key: string) => { attributes.delete(key); },
    };
  });
  let master: ReturnType<typeof real.timeline>;
  const moduleRecord = { exports: {} as { buildDepthSequence: (root: unknown, scenes: unknown[], refresh: () => void) => () => void } };
  const code = ts.transpileModule(readFileSync("src/home/build-depth-sequence.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function("require", "exports", "innerHeight", code)(
    (name: string) => {
      if (name.includes("scene-activity")) return activity;
      if (name.includes("depth-sequence")) return planning;
      if (name === "gsap") return { default: { set: real.set, timeline: (config: Record<string, unknown>) => {
        const { scrollTrigger, ...options } = config;
        assert.equal((scrollTrigger as Record<string, unknown>).scrub, 1.5);
        master = real.timeline({ ...options, paused: true });
        master.scrollTrigger = { start: 0, end: 10000, kill() {} };
        return master;
      } } };
      return { registerSectionNavigation: () => () => {} };
    }, moduleRecord.exports, 800,
  );
  const durations = [1, 2, 3];
  const scenes = elements.map((element, index) => ({ element, id: String(index), timeline: real.timeline({ paused: true }).to({}, { duration: durations[index] }), targets: [] }));
  const cleanup = moduleRecord.exports.buildDepthSequence({}, scenes, () => {});
  const plan = planDepthSequence(durations);
  for (const direction of [false, true, false]) {
    for (const index of direction ? [1, 0] : [0, 1]) {
      master.time(plan[index].transition + depthTransitionDuration / 2);
      assert.equal(elements[index].getAttribute("data-scene-phase"), "transition");
      assert.equal(elements[index + 1].getAttribute("data-scene-phase"), "transition");
      master.time(plan[index].transition + depthTransitionDuration + 0.05);
      assert.equal(elements[index].getAttribute("data-scene-phase"), "dormant");
      assert.equal(elements[index + 1].getAttribute("data-scene-phase"), "reading");
    }
  }
  cleanup();
  assert.ok(elements.every((element) => element.getAttribute("data-scene-phase") === null));
  master.kill();
  real.ticker.sleep();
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
