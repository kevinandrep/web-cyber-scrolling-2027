import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import * as physics from "../src/companion/physics.ts";
import * as sprites from "../src/companion/sprites.ts";
import * as flight from "../src/companion/flight.ts";
import { bindRobotKeyboard } from "../src/companion/keyboard.ts";

test("el motor descansa, vuela a contenedores, responde al teclado y libera sus eventos al ocultarse", async () => {
  // Run the real engine against deterministic canvas/DOM adapters, without a browser or network.
  const frames = new Map<number, (time: number) => void>();
  let frameId = 0;
  let clock = 0;
  const events = new Map<string, unknown>();
  const windowEvents = new Map<string, unknown>();
  const drawings: { src: string; sx: number; sy: number; mirrored: boolean }[] = [];
  let mirrored = false;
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
    setTransform() {}, clearRect() {}, save() { mirrored = false; }, restore() {}, translate() {}, scale(x: number) { mirrored = x < 0; },
    drawImage(image: Texture, sx: number, sy: number) { drawings.push({ src: image.src, sx, sy, mirrored }); },
  };
  const document = { hidden: false, addEventListener(name: string, callback: unknown) { events.set(name, callback); }, removeEventListener(name: string) { events.delete(name); } };
  const window = { addEventListener(name: string, callback: unknown) { windowEvents.set(name, callback); }, removeEventListener(name: string) { windowEvents.delete(name); } };
  const moduleRecord = { exports: {} as Record<string, unknown> };
  const code = ts.transpileModule(readFileSync("src/companion/engine.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const requireAdapter = (name: string) => {
    if (name === "./physics") return physics;
    if (name === "./sprites") return sprites;
    if (name === "./flight") return flight;
    if (name === "./speech-dom") return {};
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
  const keyboardPage = Object.assign(new EventTarget(), { hidden: false });
  const keyboardWindow = new EventTarget();
  const disposeKeyboard = bindRobotKeyboard(engine, keyboardPage as unknown as Document, keyboardWindow as unknown as Window);
  const keyboard = (type: string, key: string, code: string, repeat = false) => {
    const event = new Event(type, { cancelable: true });
    Object.assign(event, { key, code, repeat });
    keyboardPage.dispatchEvent(event);
    return event;
  };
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
    for (const [key, code] of [["w", "KeyW"], ["ArrowUp", "ArrowUp"]]) {
      const groundedY = position()[1];
      assert.equal(keyboard("keydown", key, code).defaultPrevented, true);
      assert.ok(drawings.at(-1)!.src.endsWith("jetpack.webp"), "The DOM keydown should immediately show the jetpack, rather than the jump sprite");
      const thrustStart = drawings.length;
      advance(30);
      const firstHeight = position()[1];
      keyboard("keydown", key, code, true);
      advance(30);
      assert.ok(firstHeight < groundedY && position()[1] < firstHeight, "Holding the real key must keep ascending from the ground for an entire second");
      assert.ok(drawings.slice(thrustStart).every(({ src }) => src.endsWith("jetpack.webp")));
      keyboard("keyup", key, code);
      assert.ok(!drawings.at(-1)!.src.endsWith("jetpack.webp"), "The DOM keyup should immediately switch the jetpack off");
      advance(120);
    }
    keyboard("keydown", " ", "Space");
    advance(2);
    assert.ok(drawings.at(-1)!.src.endsWith("jump.webp"), "The real Space event triggers a jump without enabling thrusters");
    keyboard("keyup", " ", "Space");
    advance(120);
    const startX = position()[0];
    engine.command("explore");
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
    engine.command("explore");
    advance(15);
    world.platforms = world.platforms.filter(({ id }) => id !== "card");
    advance(180);
    assert.ok(position()[1] > 450, "A removed destination cancels the flight and the robot falls safely to the floor");
    world.platforms.push({ id: "card", left: 260, right: 460, y: 350, label: "tarjeta HTML" });
    engine.command("explore");
    advance(15);
    assert.ok(drawings.at(-1)!.src.endsWith("jetpack.webp"));
    const beforeManual = position();
    engine.key("w", true);
    engine.key("d", true);
    advance(15);
    engine.key("d", false);
    assert.ok(position()[0] > beforeManual[0] && position()[1] < beforeManual[1], "W automatically ascends and D steers right, without requiring an up key");
    assert.equal(drawings.at(-1)!.mirrored, false);
    assert.ok(drawings.at(-1)!.src.endsWith("jetpack.webp"), "Taking control must never cancel the jetpack animation");
    const beforeReturn = position();
    engine.key("a", true);
    advance(15);
    engine.key("a", false);
    assert.ok(position()[0] < beforeReturn[0] && position()[1] < beforeReturn[1], "A steers left while W continues to provide automatic lift");
    assert.equal(drawings.at(-1)!.mirrored, true, "The sprite faces left when steering left");
    const ascending = position();
    engine.key("w", true);
    advance(10);
    assert.ok(position()[1] < ascending[1], "Repeated W keydown must not toggle thrust off");
    const hoverStart = drawings.length;
    advance(120);
    const hoverFrames = drawings.slice(hoverStart);
    assert.ok(hoverFrames.every(({ src }) => src.endsWith("jetpack.webp")));
    assert.equal(new Set(hoverFrames.map(({ sx, sy }) => `${sx},${sy}`)).size, 8, "The jetpack keeps looping all eight frames while W is held");
    engine.key("ArrowUp", true);
    engine.key("w", false);
    advance(2);
    assert.ok(drawings.at(-1)!.src.endsWith("jetpack.webp"), "Releasing W must keep thrust on if ArrowUp is still held");
    const releasePosition = position();
    engine.key("ArrowUp", false);
    advance(2);
    assert.ok(!drawings.at(-1)!.src.endsWith("jetpack.webp"));
    assert.ok(position()[1] > releasePosition[1], "Releasing W immediately restores gravity");
    advance(180);
    assert.ok(!drawings.at(-1)!.src.endsWith("jetpack.webp"), "Releasing W switches the jetpack off and allows a gravity-driven landing");
    engine.command("jump");
    advance(2);
    assert.ok(drawings.at(-1)!.src.endsWith("jump.webp"), "Space's jump command uses a ballistic jump without the jetpack");
    advance(120);
    const resting = position();
    engine.key("w", true);
    advance(20);
    assert.ok(position()[1] < resting[1], "Holding W alone starts ascending again");
    engine.clearKeys();
    advance(2);
    assert.ok(!drawings.at(-1)!.src.endsWith("jetpack.webp"), "Losing focus also releases the thrusters");
    engine.setPaused(true);
    assert.equal(frames.size, 0);
    const pausedDraws = drawings.length;
    advance(30);
    assert.equal(drawings.length, pausedDraws);
    engine.setPaused(false);
    advance(2);
    assert.ok(drawings.length > pausedDraws);
  } finally {
    disposeKeyboard();
    engine.destroy();
  }
  assert.equal(frames.size, 0);
  assert.equal(events.size, 0);
  assert.equal(windowEvents.size, 0);
});
