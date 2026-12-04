import test from "node:test";
import assert from "node:assert/strict";
import { bindRobotKeyboard } from "../src/companion/keyboard.ts";

function keyboardHarness() {
  const page = Object.assign(new EventTarget(), { hidden: false, modalOpen: false, querySelector: () => page.modalOpen ? {} : null });
  const browser = new EventTarget();
  const pressed = new Set<string>();
  const commands: string[] = [];
  let cleared = 0;
  const dispose = bindRobotKeyboard({
    key: (key, down) => { if (down) pressed.add(key); else pressed.delete(key); },
    command: (action) => commands.push(action),
    clearKeys: () => { pressed.clear(); cleared++; },
  }, page as unknown as Document, browser as unknown as Window);
  function dispatch(type: string, key = "", options: { editable?: boolean; button?: boolean; robot?: boolean; repeat?: boolean; ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean; isComposing?: boolean } = {}) {
    const event = new Event(type, { cancelable: true });
    const target = { closest: (selector: string) => {
      if (selector.includes("input")) return options.editable ? target : null;
      if (selector.includes("data-robot-character")) return options.robot ? target : null;
      return options.button ? target : null;
    } };
    Object.assign(event, { key, repeat: false, ctrlKey: false, altKey: false, metaKey: false, isComposing: false, ...options, composedPath: () => [target] });
    page.dispatchEvent(event);
    return event;
  }
  return { page, browser, pressed, commands, dispatch, dispose, cleared: () => cleared };
}

test("las teclas controlan al robot desde la página sin enfocar al personaje y cada gesto se ejecuta una vez", () => {
  const robot = keyboardHarness();
  try {
    assert.equal(robot.dispatch("keydown", "ArrowRight").defaultPrevented, true);
    assert.ok(robot.pressed.has("ArrowRight"));
    robot.dispatch("keyup", "ArrowRight");
    assert.equal(robot.pressed.size, 0);
    for (const key of [" ", "W", "g", "b", "p"]) {
      assert.equal(robot.dispatch("keydown", key).defaultPrevented, true);
      robot.dispatch("keydown", key, { repeat: true });
    }
    assert.deepEqual(robot.commands, ["jump", "wave", "sit", "point"]);
    assert.ok(robot.pressed.has("w"), "Holding W is a sustained input rather than a toggle command");
    robot.dispatch("keyup", "W");
    assert.ok(!robot.pressed.has("w"));
    for (const key of ["w", "A", "s", "D", "ArrowUp", "ArrowDown"]) {
      assert.equal(robot.dispatch("keydown", key).defaultPrevented, true);
      const normalized = key.length === 1 ? key.toLowerCase() : key;
      assert.ok(robot.pressed.has(normalized));
      robot.dispatch("keyup", key);
      assert.ok(!robot.pressed.has(normalized));
    }
    assert.deepEqual(robot.commands, ["jump", "wave", "sit", "point"], "WASD must move rather than trigger the old gestures");
    assert.equal(robot.dispatch("keydown", "f").defaultPrevented, false, "F is no longer assigned to the jetpack");
  } finally { robot.dispose(); }
});

test("los formularios, los atajos del navegador y el espacio en botones conservan su comportamiento", () => {
  const robot = keyboardHarness();
  try {
    for (const key of ["ArrowLeft", " ", "f", "w", "a", "s", "d", "g", "b", "p"]) {
      assert.equal(robot.dispatch("keydown", key, { editable: true }).defaultPrevented, false);
    }
    for (const modifier of ["ctrlKey", "metaKey", "altKey", "isComposing"] as const) robot.dispatch("keydown", "w", { [modifier]: true });
    assert.equal(robot.dispatch("keydown", " ", { button: true }).defaultPrevented, false);
    assert.equal(robot.dispatch("keydown", "Enter", { button: true }).defaultPrevented, false);
    assert.deepEqual(robot.commands, []);
    assert.equal(robot.pressed.size, 0);
    robot.dispatch("keydown", " ", { button: true, robot: true });
    assert.deepEqual(robot.commands, ["jump"]);
  } finally { robot.dispose(); }
});

test("el robot no captura las teclas ni mantiene movimiento detrás de una ventana modal", () => {
  const robot = keyboardHarness();
  try {
    robot.dispatch("keydown", "ArrowRight");
    assert.ok(robot.pressed.has("ArrowRight"));
    robot.page.modalOpen = true;
    assert.equal(robot.dispatch("keydown", "w").defaultPrevented, false);
    assert.equal(robot.pressed.size, 0);
    robot.dispatch("keydown", " ");
    assert.deepEqual(robot.commands, []);
    robot.page.modalOpen = false;
    robot.dispatch("keydown", "w");
    assert.ok(robot.pressed.has("w"));
  } finally { robot.dispose(); }
});

test("cambiar de ventana, ocultar la pestaña o enfocar un campo libera las teclas y desactivar el robot elimina los controles", () => {
  const robot = keyboardHarness();
  robot.dispatch("keydown", "ArrowLeft");
  robot.browser.dispatchEvent(new Event("blur"));
  assert.equal(robot.pressed.size, 0);
  robot.dispatch("keydown", "ArrowRight");
  robot.dispatch("focusin", "", { editable: true });
  assert.equal(robot.pressed.size, 0);
  robot.dispatch("keydown", "ArrowLeft");
  robot.page.hidden = true;
  robot.page.dispatchEvent(new Event("visibilitychange"));
  assert.equal(robot.pressed.size, 0);
  robot.dispatch("keydown", "ArrowRight");
  robot.dispatch("keyup", "ArrowRight", { editable: true, ctrlKey: true });
  assert.equal(robot.pressed.size, 0);
  robot.dispose();
  const cleared = robot.cleared();
  assert.equal(robot.dispatch("keydown", "ArrowLeft").defaultPrevented, false);
  robot.dispatch("keydown", "f");
  robot.browser.dispatchEvent(new Event("blur"));
  assert.deepEqual(robot.commands, []);
  assert.equal(robot.pressed.size, 0);
  assert.equal(robot.cleared(), cleared);
});
