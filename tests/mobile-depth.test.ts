import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import * as planning from "../src/home/mobile-depth-plan.ts";
import * as activity from "../src/home/scene-activity.ts";

test("el recorrido móvil mezcla escenas en profundidad y reserva scroll para leer artículos largos", () => {
  const plan = planning.planMobileDepth([640, 1200, 640, 2600], 640);
  assert.equal(plan[0].overflow, 0);
  assert.equal(plan[3].overflow, 1960);
  assert.ok(plan[3].reading > plan[1].reading);
  for (let index = 1; index < plan.length; index++) {
    assert.equal(plan[index].start, plan[index - 1].exitAt);
    assert.ok(Math.abs(plan[index].readAt - plan[index].start - planning.mobileDepthTransition) < 1e-9);
  }
  assert.ok(planning.planMobileDepth([100], 0)[0].reading > 0);
});

for (const [cubeEnabled, cardWidth, viewportHeight] of [[false, 350, 640], [true, 350, 640], [true, 820, 320]] as const) test(`GSAP restaura escenas y títulos: cubo=${cubeEnabled}, tarjeta=${cardWidth}, alto=${viewportHeight}`, () => {
  const require = createRequire(import.meta.url);
  const real = require("gsap").gsap;
  class Element {
    scrollHeight = viewportHeight;
    clientWidth = cardWidth;
    rotationY = 0;
    offsetTop = 16;
    offsetHeight = 90;
    parentElement = { offsetTop: 16 };
    scrollContent?: Element;
    inert = false;
    autoAlpha = 1;
    x = 0;
    y = 0;
    scale = 1;
    filter = "blur(0px)";
    force3D = false;
    zIndex = 0;
    transformOrigin = "";
    attributes = new Map<string, string>();
    classList = { add() {}, remove() {} };
    querySelector(selector: string) { return selector === "[data-institution-scroll]" ? this.scrollContent ?? null : null; }
    querySelectorAll() { return []; }
    setAttribute(key: string, value: string) { this.attributes.set(key, value); }
    removeAttribute(key: string) { this.attributes.delete(key); }
    hasAttribute(key: string) { return this.attributes.has(key); }
    getAttribute(key: string) { return this.attributes.get(key) ?? null; }
  }
  const hero = new Element();
  const campus = new Element();
  const workshop = new Element();
  const serviceIntro = new Element();
  const service = new Element();
  const serviceTwo = new Element();
  service.setAttribute("data-service-card", "");
  serviceTwo.setAttribute("data-service-card", "");
  const complex = new Element();
  const intro = new Element();
  const page = new Element();
  const pageContent = new Element();
  pageContent.scrollHeight = 1800;
  page.scrollContent = pageContent;
  page.setAttribute("data-institution-item", "");
  const markers = new Map(["sedes", "talleres", "servicios", "complejo", "institucion"].map((name) => [name, new Element()]));
  const selectors = new Map<string, Element>([
    ["[data-hero]", hero], ["[data-workshops]", workshop], ["[data-mobile-service-intro]", serviceIntro],
    ["#complejo", complex], ["[data-mobile-institution-intro]", intro],
    ["[data-campus-stage] > [data-section-marker-anchor] [data-section-marker]", markers.get("sedes")!],
    ...Array.from(markers, ([name, element]) => [`#${name} [data-section-marker]`, element] as [string, Element]),
  ]);
  const root = {
    clientHeight: viewportHeight, classList: { add() {}, remove() {} },
    style: {
      values: new Map<string, string>(),
      getPropertyValue(name: string) { return this.values.get(name) ?? ""; },
      setProperty(name: string, value: string) { this.values.set(name, value); },
      removeProperty(name: string) { this.values.delete(name); },
    },
    querySelector: (selector: string) => selectors.get(selector) ?? null,
    querySelectorAll: (selector: string) => selector === "[data-campus]" ? [campus] : selector === "[data-wheel] > article" ? [service, serviceTwo] : [page],
  };
  const registrations = new Map<string, () => { target: number }>();
  let master: ReturnType<typeof real.timeline>;
  const adapter = { default: {
    set: real.set,
    timeline: (config: Record<string, unknown>) => {
      const { scrollTrigger, ...options } = config;
      assert.equal((scrollTrigger as Record<string, unknown>).pin, true);
      assert.equal((scrollTrigger as Record<string, unknown>).scrub, 0.6);
      master = real.timeline({ ...options, paused: true });
      master.scrollTrigger = { start: 0, end: 10000, kill() {} };
      return master;
    },
  } };
  const moduleRecord = { exports: {} as { buildMobileDepth: (root: unknown, name: string, portrait: boolean) => () => void } };
  const code = ts.transpileModule(readFileSync("src/home/build-mobile-depth.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function("require", "exports", "window", "document", code)(
    (name: string) => name === "gsap" ? adapter : name.includes("mobile-depth-plan") ? planning : name.includes("scene-activity") ? activity : {
      registerSectionNavigation: (id: string, resolve: () => { target: number }) => {
        registrations.set(id, resolve); return () => { registrations.delete(id); };
      },
      timelineScrollPosition: (start: number, end: number, time: number, duration: number) => start + (end - start) * time / duration,
    },
    moduleRecord.exports, { innerWidth: 390 }, { querySelector: () => ({ getBoundingClientRect: () => ({ height: 80 }) }) },
  );
  const cleanup = moduleRecord.exports.buildMobileDepth(root, "mobile", cubeEnabled);
  assert.equal(root.style.getPropertyValue("--institution-marker-bottom"), "106px");
  const plan = planning.planMobileDepth([...Array<number>(8).fill(viewportHeight), 1800], viewportHeight);
  for (let iteration = 0; iteration < 3; iteration++) {
    master.time(plan[1].start + 0.21);
    assert.ok(markers.get("sedes")!.x > 0);
    master.time(plan[1].readAt);
    assert.equal(markers.get("sedes")!.x, 0);
    assert.equal(markers.get("sedes")!.autoAlpha, 1);
    assert.equal(campus.inert, false);
    master.time(plan[1].exitAt + 0.31);
    assert.ok(markers.get("sedes")!.x > 0);
    master.time(plan[1].readAt);
    assert.equal(markers.get("sedes")!.x, 0);
    assert.equal(campus.scale, 1);
    assert.equal(campus.filter, "none");
    assert.equal(campus.y, 0, "There is no vertical translation during scene blending");
  }
  for (const progress of [0.1, 0.5, 0.9, 0.5, 0.1]) {
    master.time(plan[1].start + planning.mobileDepthTransition * progress);
    assert.equal(hero.filter, "none", "The outgoing mobile scene never animates a full-screen blur");
    assert.equal(campus.filter, "none", "The incoming mobile scene never animates a full-screen blur");
    assert.ok(campus.scale > 0.78 && campus.scale < 1, "Depth zoom remains reversible with scroll");
    assert.ok(campus.autoAlpha > 0 && campus.autoAlpha < 1, "Cross-fade remains gradual with scroll");
    assert.equal(campus.force3D, true);
  }
  for (const progress of [0.1, 0.5, 0.9, 0.5, 0.1]) {
    master.time(plan[5].start + planning.mobileDepthTransition * progress);
    if (cubeEnabled) {
      assert.ok(Math.abs(service.rotationY + 90 * progress) < 0.001);
      assert.ok(Math.abs(serviceTwo.rotationY - 90 * (1 - progress)) < 0.001);
      assert.ok(Math.abs(serviceTwo.rotationY - service.rotationY - 90) < 0.001, "Faces remain perpendicular throughout the cube turn");
      assert.ok(serviceTwo.transformOrigin.endsWith(`-${cardWidth / 2}px`), "Both faces pivot around half the card width");
      assert.equal(service.autoAlpha, 1, "The cube face remains opaque during the turn");
      assert.equal(serviceTwo.scale, 1, "The cube does not enlarge cards towards the camera");
    } else {
      assert.equal(service.rotationY, 0);
      assert.equal(serviceTwo.rotationY, 0, "Landscape retains depth transitions");
    }
  }
  master.time(plan[5].readAt);
  assert.equal(serviceTwo.rotationY, 0);
  master.time(plan[8].exitAt - 0.01);
  assert.ok(pageContent.y < -1100, "The entire long article can pass through the reading viewport");
  for (const progress of [0, 0.25, 0.5, 0.9, 1, 0.5, 0]) {
    master.time(plan[8].readAt + plan[8].reading * progress);
    assert.equal(page.y, 0, "The viewport-sized fade mask remains stationary in both scroll directions");
    assert.ok(Math.abs(pageContent.y + (1800 - viewportHeight) * progress) < 0.001, "Only the article moves beneath the fixed mask");
    assert.equal(pageContent.scrollHeight, 1800, "The reading height does not change while scrolling or refreshing");
  }
  cleanup();
  assert.equal(root.style.getPropertyValue("--institution-marker-bottom"), "");
  assert.equal(registrations.size, 0);
  assert.equal(page.inert, false);
  master.kill();
  real.ticker.sleep();
});
