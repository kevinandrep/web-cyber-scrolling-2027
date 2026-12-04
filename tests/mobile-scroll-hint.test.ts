import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import type { ScrollHintState } from "../src/components/mobile-scroll-hint.ts";
import { mobileQuery } from "../src/lib/responsive-policy.ts";

const moduleRecord = { exports: {} as typeof import("../src/components/mobile-scroll-hint.ts") };
const code = ts.transpileModule(readFileSync("src/components/mobile-scroll-hint.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
new Function("require", "exports", code)(() => ({ mobileQuery }), moduleRecord.exports);
const { bindMobileScrollHint, scrollHintTiming } = moduleRecord.exports;

function setup(mobile = true) {
  let now = 0;
  let next = 0;
  const timers = new Map<number, { at: number; callback: () => void }>();
  const states: ScrollHintState[] = [];
  const media = Object.assign(new EventTarget(), { matches: mobile });
  const page = Object.assign(new EventTarget(), {
    hidden: false, modal: false, editing: false,
    documentElement: { scrollHeight: 5000 },
    querySelector: () => page.modal ? {} : null,
    activeElement: { closest: () => page.editing ? {} : null },
  });
  const view = Object.assign(new EventTarget(), {
    innerHeight: 800, scrollY: 0, matchMedia: () => media,
    setTimeout: (callback: () => void, delay: number) => { const id = ++next; timers.set(id, { at: now + delay, callback }); return id; },
    clearTimeout: (id: number) => { timers.delete(id); },
  });
  const cleanup = bindMobileScrollHint((state) => states.push(state), page as unknown as Document, view as unknown as Window);
  function advance(ms: number) {
    const end = now + ms;
    while (true) {
      const pending = Array.from(timers).filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!pending) break;
      now = pending[1].at;
      timers.delete(pending[0]);
      pending[1].callback();
    }
    now = end;
  }
  return { view, page, media, states, timers, cleanup, advance, event: (name: string) => view.dispatchEvent(new Event(name)) };
}

test("el indicador espera inactividad, aparece brevemente y desaparece al retomar el scroll", () => {
  const hint = setup();
  hint.advance(scrollHintTiming.idle - 1);
  assert.equal(hint.states.length, 0);
  hint.advance(1);
  assert.deepEqual(hint.states.at(-1), { visible: true, direction: "down" });
  hint.advance(scrollHintTiming.visible);
  assert.equal(hint.states.at(-1)?.visible, false);
  hint.advance(scrollHintTiming.cooldown - 1);
  assert.equal(hint.states.at(-1)?.visible, false);
  hint.advance(1);
  assert.equal(hint.states.at(-1)?.visible, true);
  hint.event("scroll");
  assert.equal(hint.states.at(-1)?.visible, false);
  hint.advance(scrollHintTiming.idle - 1);
  assert.equal(hint.states.at(-1)?.visible, false);
  hint.cleanup();
  assert.equal(hint.timers.size, 0);
});

test("un solo indicador señala ambas direcciones en medio y solo subir al llegar al final", () => {
  const hint = setup();
  hint.view.scrollY = 1600;
  hint.event("scroll");
  hint.advance(scrollHintTiming.idle);
  assert.deepEqual(hint.states.at(-1), { visible: true, direction: "both" });
  hint.view.scrollY = 4200;
  hint.event("scroll");
  hint.advance(scrollHintTiming.idle);
  assert.deepEqual(hint.states.at(-1), { visible: true, direction: "up" });
  hint.cleanup();
});

test("se suprime en escritorio, formularios, modales y pestañas ocultas sin interrumpir gestos largos", () => {
  const hint = setup(false);
  hint.advance(60000);
  assert.equal(hint.states.length, 0);
  assert.equal(hint.timers.size, 0);
  hint.media.matches = true;
  hint.media.dispatchEvent(new Event("change"));
  hint.page.modal = true;
  hint.advance(scrollHintTiming.idle);
  assert.equal(hint.states.length, 0);
  hint.page.modal = false;
  hint.page.editing = true;
  hint.advance(scrollHintTiming.idle);
  assert.equal(hint.states.length, 0);
  hint.page.editing = false;
  hint.event("pointerdown");
  hint.advance(scrollHintTiming.idle * 2);
  assert.equal(hint.states.length, 0);
  hint.event("pointerup");
  hint.advance(scrollHintTiming.idle);
  assert.equal(hint.states.at(-1)?.visible, true);
  hint.page.hidden = true;
  hint.page.dispatchEvent(new Event("visibilitychange"));
  assert.equal(hint.states.at(-1)?.visible, false);
  assert.equal(hint.timers.size, 0);
  hint.page.hidden = false;
  hint.media.matches = false;
  hint.media.dispatchEvent(new Event("change"));
  hint.advance(60000);
  assert.equal(hint.states.at(-1)?.visible, false);
  hint.cleanup();
  hint.event("scroll");
  assert.equal(hint.timers.size, 0);
});
