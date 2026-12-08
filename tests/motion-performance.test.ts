import test from "node:test";
import assert from "node:assert/strict";
import { monitorScrollPerformance, ScrollFrameBudget } from "../src/home/motion-performance.ts";
import { createSceneActivity } from "../src/home/scene-activity.ts";

test("la calidad se reduce por fotogramas lentos sostenidos, sin depender del dispositivo ni de un salto aislado", () => {
  const smooth = new ScrollFrameBudget();
  for (let i = 0; i < 120; i++) smooth.sample(1 + i * 16.67);
  assert.equal(smooth.quality, "balanced");
  smooth.sample(4000);
  for (let i = 1; i <= 24; i++) smooth.sample(4000 + i * 16.67);
  assert.equal(smooth.quality, "balanced");
  const slow = new ScrollFrameBudget();
  for (let i = 0; i <= 24; i++) slow.sample(1 + i * 33.34);
  assert.equal(slow.quality, "light");
  slow.resetClock();
  for (let i = 0; i < 60; i++) slow.sample(2000 + i * 16.67);
  assert.equal(slow.quality, "light", "Quality does not oscillate during the same visit");
});

test("la medición no ejecuta bucles en reposo, se detiene al ocultar la pestaña y libera sus listeners", () => {
  let now = 1;
  let next = 0;
  const frames = new Map<number, FrameRequestCallback>();
  const attributes = new Map<string, string>();
  const root = {
    getAttribute: (name: string) => attributes.get(name) ?? null,
    setAttribute: (name: string, value: string) => { attributes.set(name, value); },
    removeAttribute: (name: string) => { attributes.delete(name); },
  };
  const view = Object.assign(new EventTarget(), {
    performance: { now: () => now },
    requestAnimationFrame: (callback: FrameRequestCallback) => { frames.set(++next, callback); return next; },
    cancelAnimationFrame: (id: number) => { frames.delete(id); },
  });
  const page = Object.assign(new EventTarget(), { hidden: false });
  const monitor = monitorScrollPerformance(root as unknown as HTMLElement, view as unknown as Window, page as unknown as Document);
  assert.equal(frames.size, 0);
  view.dispatchEvent(new Event("scroll"));
  for (let i = 0; i < 25; i++) {
    const pending = [...frames.values()]; frames.clear();
    pending.forEach((callback) => callback(now)); now += 33.34;
  }
  assert.equal(monitor.quality(), "light");
  assert.equal(frames.size, 0);
  view.dispatchEvent(new Event("scroll"));
  assert.equal(frames.size, 0);
  page.hidden = true;
  page.dispatchEvent(new Event("visibilitychange"));
  assert.equal(frames.size, 0);
  monitor.destroy();
  assert.equal(attributes.has("data-motion-quality"), false);
  view.dispatchEvent(new Event("scroll"));
  assert.equal(frames.size, 0);
  page.hidden = false;
  const smooth = monitorScrollPerformance(root as unknown as HTMLElement, view as unknown as Window, page as unknown as Document);
  view.dispatchEvent(new Event("scroll"));
  assert.equal(frames.size, 1);
  now += 2000;
  const pending = [...frames.values()]; frames.clear();
  pending.forEach((callback) => callback(now));
  assert.equal(frames.size, 0, "The sampling loop stops after scroll and scrub have settled");
  assert.equal(smooth.quality(), "balanced");
  smooth.destroy();
});

test("las fases habilitan filtros solo en el cruce, no repiten escrituras y se restauran al invertir el scroll", () => {
  let writes = 0;
  const make = () => {
    const attributes = new Map<string, string>();
    const element = {
      getAttribute: (key: string) => attributes.get(key) ?? null,
      setAttribute: (key: string, value: string) => { writes++; attributes.set(key, value); },
      removeAttribute: (key: string) => { attributes.delete(key); },
    } as unknown as HTMLElement;
    return element;
  };
  const first = make();
  const second = make();
  const activity = createSceneActivity([
    { element: first, enter: 0, ready: 0, exit: 3, leave: 4.5 },
    { element: second, enter: 3, ready: 4.5, exit: Infinity, leave: Infinity },
  ]);
  activity.update(1);
  assert.equal(first.getAttribute("data-scene-phase"), "reading");
  assert.equal(second.getAttribute("data-scene-phase"), "dormant");
  const count = writes;
  for (let i = 0; i < 100; i++) activity.update(1 + i / 100);
  assert.equal(writes, count);
  activity.update(3.2);
  assert.equal(first.getAttribute("data-scene-phase"), "transition");
  assert.equal(second.getAttribute("data-scene-phase"), "transition");
  activity.update(5);
  assert.equal(first.getAttribute("data-scene-phase"), "dormant");
  assert.equal(second.getAttribute("data-scene-phase"), "reading");
  activity.update(3.2);
  assert.equal(first.getAttribute("data-scene-phase"), "transition");
  activity.update(1);
  assert.equal(first.getAttribute("data-scene-phase"), "reading");
  assert.equal(second.getAttribute("data-scene-phase"), "dormant");
  activity.destroy();
  assert.equal(first.getAttribute("data-scene-phase"), null);
  assert.equal(second.getAttribute("data-scene-phase"), null);
});
