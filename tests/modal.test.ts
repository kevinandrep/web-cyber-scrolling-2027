import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { lockPageScroll } from "../src/lib/scroll-lock.ts";

test("la ventana mantiene el fondo bloqueado durante la salida y Escape espera a que termine la animación", () => {
  const effects: (() => void | (() => void))[] = [];
  const cleanups: (() => void)[] = [];
  let closeAnimation: (() => void) | undefined;
  let closeCount = 0;
  let focusCount = 0;
  let closingTweens = 0;
  const rootStyle = { overflow: "auto", scrollbarGutter: "", overscrollBehavior: "" };
  const bodyStyle = { overflow: "" };
  const page = { documentElement: { style: rootStyle }, body: { style: bodyStyle } } as unknown as Document;
  const dialog = { open: false, showModal() { this.open = true; }, close() { this.open = false; }, getBoundingClientRect: () => ({ left: 50, right: 750, top: 50, bottom: 650 }) };
  const refs = [dialog, { focus: () => { focusCount++; } }];
  let refIndex = 0;
  const react = {
    useEffect: (effect: () => void | (() => void)) => effects.push(effect),
    useRef: (initial: unknown) => ({ current: refIndex < refs.length ? refs[refIndex++] : initial }),
    useState: (initial: unknown) => [initial, () => {}],
  };
  const gsap = {
    fromTo() {}, killTweensOf() {},
    to: (_target: unknown, options: { onComplete: () => void }) => { closingTweens++; closeAnimation = options.onComplete; },
  };
  type Tree = { type: string; props: Record<string, unknown> & { children?: Tree[] } };
  const jsx = (type: string, props: Tree["props"]): Tree => ({ type, props });
  const moduleRecord = { exports: {} as { default: (props: unknown) => Tree } };
  const code = ts.transpileModule(readFileSync("src/components/Modal.tsx", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const requireAdapter = (name: string) => {
    if (name === "react") return react;
    if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
    if (name === "react-dom") return { createPortal: (tree: Tree) => tree };
    if (name === "gsap") return { default: gsap };
    if (name === "../lib/scroll-lock") return { lockPageScroll: () => lockPageScroll(page) };
    if (name.endsWith(".css")) return { default: {} };
    throw new Error("Unexpected dependency: " + name);
  };
  new Function("require", "exports", "document", "matchMedia", code)(requireAdapter, moduleRecord.exports, page, () => ({ matches: false }));
  const tree = moduleRecord.exports.default({ id: "visita-complejo-cyber", title: "Complejo Deportivo Cyber", children: "Horarios y mapa", onClosed: () => { closeCount++; } });
  for (const effect of effects) {
    const cleanup = effect();
    if (cleanup) cleanups.push(cleanup);
  }
  assert.equal(tree.type, "dialog");
  assert.equal(dialog.open, true);
  assert.equal(focusCount, 1);
  assert.equal(rootStyle.overflow, "hidden");
  let prevented = false;
  (tree.props.onCancel as (event: unknown) => void)({ preventDefault: () => { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(dialog.open, true, "The native dialog remains open while fading out");
  assert.equal(rootStyle.overflow, "hidden", "Scroll must remain locked during the exit animation");
  assert.equal(closeCount, 0);
  (tree.props.onCancel as (event: unknown) => void)({ preventDefault() {} });
  assert.equal(closingTweens, 1, "Repeated close requests do not launch multiple animations");
  closeAnimation!();
  assert.equal(dialog.open, false);
  assert.equal(closeCount, 1);
  for (const cleanup of cleanups.reverse()) cleanup();
  assert.equal(rootStyle.overflow, "auto");
  assert.equal(bodyStyle.overflow, "");
});
