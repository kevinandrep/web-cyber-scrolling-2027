import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

test("el menú móvil usa la sección fijada sin medir el DOM; escritorio conserva sus mediciones", () => {
  for (const mobile of [true, false]) {
    const effects: (() => (() => void) | void)[] = [];
    const frames = new Map<number, FrameRequestCallback>();
    const active: unknown[] = [];
    let nextFrame = 0;
    let stateIndex = 0;
    let bounds = 0;
    let styles = 0;
    const element = { getBoundingClientRect: () => { bounds++; return { top: 0, bottom: 800, height: 72 }; } };
    const page = Object.assign(new EventTarget(), {
      documentElement: { scrollHeight: 3000 },
      getElementById: () => element,
    });
    const view = Object.assign(new EventTarget(), { scrollY: 200, matchMedia: () => ({ matches: mobile }) });
    const exports: { default?: () => unknown } = {};
    const code = ts.transpileModule(readFileSync("src/home/Cabecera.tsx", "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    new Function("require", "exports", "window", "document", "location", "requestAnimationFrame", "cancelAnimationFrame", "getComputedStyle", "innerHeight", code)(
      (name: string) => {
        if (name === "react") return {
          useState: (initial: unknown) => { const index = stateIndex++; return [initial, (value: unknown) => { if (index === 1) active.push(value); }]; },
          useRef: () => ({ current: element }),
          useEffect: (callback: typeof effects[number]) => effects.push(callback),
        };
        if (name === "react/jsx-runtime") return { jsx: () => null, jsxs: () => null };
        if (name === "../lib/responsive-policy") return { mobileQuery: "(max-width: 799px)" };
        if (name === "../lib/section-navigation") return {
          activePinnedSection: () => "sedes", activeVisibleSection: () => null,
          navigationChangeEvent: "navigation-change",
        };
        return { default: {} };
      },
      exports, view, page, { hash: "" },
      (callback: FrameRequestCallback) => { frames.set(++nextFrame, callback); return nextFrame; },
      (id: number) => frames.delete(id),
      () => { styles++; return { visibility: "visible" }; }, 800,
    );
    exports.default!();
    const cleanup = effects[0]();
    const pending = [...frames.values()]; frames.clear();
    pending.forEach((callback) => callback(0));
    assert.deepEqual(active, ["sedes"]);
    if (mobile) {
      assert.equal(bounds, 0, "Pinned mobile navigation must not measure animated scene bounds");
      assert.equal(styles, 0, "Pinned mobile navigation must not force computed styles");
    } else {
      assert.ok(bounds > 0);
      assert.ok(styles > 0);
    }
    cleanup?.();
  }
});
