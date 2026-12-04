import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { jumpTo, stepBody, type RobotBody } from "../src/companion/physics.ts";
import { robotAnimations, spriteFrame, spriteLayout, spriteRectangle } from "../src/companion/sprites.ts";

const arena = { width: 800, height: 650, ceiling: 0 };
const body = (): RobotBody => ({ x: 100, y: 200, vx: 0, vy: 0, width: 50, height: 110, grounded: null });

test("las ocho animaciones tienen atlas PNG transparentes de ocho fotogramas y versiones WebP", () => {
  assert.equal(Object.keys(robotAnimations).length, 8);
  for (const name of Object.keys(robotAnimations)) {
    const png = readFileSync(`public/robot/sprites/${name}.png`);
    assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.equal(png.readUInt32BE(16), spriteLayout.width);
    assert.equal(png.readUInt32BE(20), spriteLayout.height);
    assert.equal(png[25], 6);
    const webp = readFileSync(`public/robot/sprites/${name}.webp`);
    assert.equal(webp.subarray(8, 12).toString(), "WEBP");
  }
});

test("cada movimiento usa sus fotogramas reales y las poses de sentarse se mantienen al terminar", () => {
  assert.equal(spriteFrame("walk-right", 0), 0);
  assert.equal(spriteFrame("walk-right", 0.25), 3);
  assert.equal(spriteFrame("walk-right", 8 / 12), 0);
  assert.equal(spriteFrame("walk-left", 0.5), 6);
  assert.equal(spriteFrame("sit", 10), 7);
  assert.equal(spriteFrame("jetpack", 0.25), 3);
  assert.equal(spriteFrame("jetpack", 8 / 12), 0);
  assert.equal(spriteFrame("wave", -1), 0);
  for (let index = 0; index < 8; index++) {
    const frame = spriteRectangle(index);
    assert.ok(frame.x + frame.width <= spriteLayout.width);
    assert.ok(frame.y + frame.height <= spriteLayout.height);
  }
});

test("la gravedad aterriza sobre el primer elemento HTML que cruza al caer", () => {
  let actor = { ...body(), vy: 900 };
  const platforms = [{ id: "titulo", left: 20, right: 300, y: 300 }, { id: "suelo", left: 0, right: 800, y: 600 }];
  for (let step = 0; step < 60; step++) actor = stepBody(actor, platforms, 1 / 60, arena);
  assert.equal(actor.grounded, "titulo");
  assert.equal(actor.y, 300);
});

test("el robot puede saltar desde el suelo y aterrizar en otro elemento sin teletransportarse", () => {
  let actor: RobotBody = { ...body(), y: 600, grounded: "floor" };
  const jump = jumpTo(actor, { x: 260, y: 350 });
  actor = { ...actor, vx: jump.vx, vy: jump.vy, grounded: null };
  const platforms = [{ id: "card", left: 220, right: 300, y: 350 }, { id: "floor", left: 0, right: 800, y: 600 }];
  const initialX = actor.x;
  actor = stepBody(actor, platforms, 1 / 60, arena);
  assert.ok(actor.x > initialX && actor.x < 120);
  assert.ok(actor.y < 600);
  for (let step = 0; step < 120 && !actor.grounded; step++) actor = stepBody(actor, platforms, 1 / 60, arena);
  assert.equal(actor.grounded, "card");
  assert.equal(actor.y, 350);
});

test("las plataformas no bloquean al robot mientras asciende y se actualizan con el HTML", () => {
  let actor = { ...body(), y: 400, vy: -850 };
  const platforms = [{ id: "heading", left: 10, right: 300, y: 300 }];
  for (let step = 0; step < 20; step++) actor = stepBody(actor, platforms, 1 / 60, arena);
  assert.equal(actor.grounded, null);
  assert.ok(actor.y < 300);
  actor = { ...actor, grounded: "heading", x: 100, y: 300 };
  actor = stepBody(actor, [{ ...platforms[0], y: 340 }], 1 / 60, arena);
  assert.equal(actor.y, 340);
  actor = stepBody(actor, [], 1 / 60, arena);
  assert.equal(actor.grounded, null);
  assert.ok(actor.y > 340);
});

test("el personaje queda dentro de pantalla y una pausa larga no rompe la fisica", () => {
  const actor = stepBody({ ...body(), x: 32, vx: -1000 }, [], 1, arena);
  assert.equal(actor.x, 31);
  assert.ok(actor.y < 202);
  assert.ok(actor.vy <= 50);
});
