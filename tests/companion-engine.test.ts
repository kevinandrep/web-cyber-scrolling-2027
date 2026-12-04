import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import * as physics from "../src/companion/physics.ts";
import * as sprites from "../src/companion/sprites.ts";
import * as flight from "../src/companion/flight.ts";

test("el motor descansa, vuela a contenedores, responde al teclado y libera sus eventos al ocultarse", async () => {
  // Run the real engine against deterministic canvas/DOM adapters, without a browser or network.
  const frames = new Map<number, (time: number) => void>();
  let frameId = 0;
  let clock = 0;
  const events = new Map<string, unknown>();
  const windowEvents = new Map<string, unknown>();
  const drawings: { src: string; sx: number; sy: number }[] = [];
  const imageLoads: string[] = [];
  const style: Record<string, string> = {};
  const world = {
    arena: { width: 800, height: 650, ceiling: 0 },
    platforms: [
      { id: "floor", left: 10, right: 790, y: 626, label: "suelo" },
      { id: "card", left: 260, right: 460, y: 350, label: "tarjeta HTML" },
    ],
    controls: [],
  };
  class Texture {
    onload: (() => void) | null = null;
    naturalWidth = 768;
    private path = "";
    set src(value: string) { this.path = value; imageLoads.push(value); queueMicrotask(() => this.onload?.()); }
    get src() { return this.path; }
  }
  const context = {
    setTransform() {}, clearRect() {}, save() {}, restore() {}, translate() {}, scale() {},
    drawImage(image: Texture, sx: number, sy: number) { drawings.push({ src: image.src, sx, sy }); },
  };
  const document = { hidden: false, addEventListener(name: string, callback: unknown) { events.set(name, callback); }, removeEventListener(name: string) { events.delete(name); } };
  const window = { addEventListener(name: string, callback: unknown) { windowEvents.set(name, callback); }, removeEventListener(name: string) { windowEvents.delete(name); } };
  const moduleRecord = { exports: {} as Record<string, unknown> };
  const code = ts.transpileModule(readFileSync("src/companion/engine.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const requireAdapter = (name: string) => {
    if (name === "./physics") return physics;
    if (name === "./sprites") return sprites;
    if (name === "./flight") return flight;
    if (name === "./dom-world") return { readWorld: () => world, visibleElement: () => true, elementId: () => "card" };
    throw new Error("Unexpected dependency: " + name);
  };
  new Function("require", "module", "exports", "Image", "document", "window", "innerWidth", "innerHeight", "devicePixelRatio", "requestAnimationFrame", "cancelAnimationFrame", code)(
    requireAdapter, moduleRecord, moduleRecord.exports, Texture, document, window, 800, 650, 1,
    (callback: (time: number) => void) => { frames.set(++frameId, callback); return frameId; },
    (id: number) => frames.delete(id),
  );
  type Engine = { command: (command: string) => void; key: (key: string, down: boolean) => void; clearKeys: () => void; setPaused: (paused: boolean) => void; destroy: () => void };
  const Constructor = moduleRecord.exports.CyberEngine as new (elements: unknown) => Engine;
  let loaded: () => void = () => {};
  const ready = new Promise<void>((resolve) => { loaded = resolve; });
  const engine = new Constructor({ canvas: { getContext: () => context }, hitbox: { style }, onReady: loaded, onError: () => assert.fail("Sprites should load"), onActivity: () => {}, random: () => 0.5 });
  await ready;
  assert.equal(imageLoads.length, 8);
  const advance = (count: number) => {
    for (let frame = 0; frame < count; frame++) {
      const callbacks = [...frames.values()];
      frames.clear();
      clock += 1000 / 60;
      callbacks.forEach((callback) => callback(clock));
    }
  };
  try {
    advance(480);
    assert.ok(drawings.every(({ src }) => src.endsWith("idle.webp")), "Idle should dominate before the first autonomous trip");
    const position = () => [...style.transform.matchAll(/(-?[\d.]+)px/g)].map((match) => Number(match[1]));
    const startX = position()[0];
    engine.command("fly");
    advance(30);
    assert.ok(drawings.at(-1)!.src.endsWith("jetpack.webp"));
    assert.ok(position()[0] < startX && position()[0] > 320, "Powered flight moves continuously, without teleportation");
    engine.setPaused(true);
    const flightPosition = position();
    advance(60);
    assert.deepEqual(position(), flightPosition, "Pausing freezes flight as well as animation");
    engine.setPaused(false);
    advance(240);
    assert.ok(position()[1] < 300, "The robot should stand on the HTML card, above the floor");
    assert.ok(drawings.at(-1)!.src.endsWith("idle.webp"), "The robot returns to idle after landing");
    const idleStart = drawings.length;
    advance(480);
    assert.ok(drawings.slice(idleStart).every(({ src }) => src.endsWith("idle.webp")), "Landing is followed by a long quiet interval");
    const previousX = position()[0];
    engine.key("ArrowRight", true);
    advance(15);
    engine.key("ArrowRight", false);
    engine.clearKeys();
    assert.ok(position()[0] > previousX);
    assert.ok(drawings.some(({ src }) => src.endsWith("walk-right.webp")));
    engine.command("wave");
    advance(100);
    const waving = drawings.filter(({ src }) => src.endsWith("wave.webp"));
    assert.ok(new Set(waving.map(({ sx, sy }) => `${sx},${sy}`)).size >= 4);
    engine.command("sit");
    advance(70);
    assert.ok(drawings.at(-1)!.src.endsWith("sit.webp"));
    assert.equal(drawings.at(-1)!.sx, 576);
    assert.equal(drawings.at(-1)!.sy, 256);
    engine.command("fly");
    advance(15);
    world.platforms = world.platforms.filter(({ id }) => id !== "card");
    advance(180);
    assert.ok(position()[1] > 450, "A removed destination cancels the flight and the robot falls safely to the floor");
    engine.setPaused(true);
    assert.equal(frames.size, 0);
    const pausedDraws = drawings.length;
    advance(30);
    assert.equal(drawings.length, pausedDraws);
    engine.setPaused(false);
    advance(2);
    assert.ok(drawings.length > pausedDraws);
  } finally {
    engine.destroy();
  }
  assert.equal(frames.size, 0);
  assert.equal(events.size, 0);
  assert.equal(windowEvents.size, 0);
});
