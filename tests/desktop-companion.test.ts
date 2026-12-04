import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { mobileQuery } from "../src/lib/responsive-policy.ts";

test("la mascota no se monta en móviles y responde a cambios de tamaño sin recargar la página", () => {
  let width = 390;
  let notified = 0;
  let serverSnapshot: boolean | undefined;
  let subscribe: ((callback: () => void) => () => void) | undefined;
  const listeners = new Set<() => void>();
  const mascot = () => null;
  const moduleRecord = { exports: {} as { default: () => { type: unknown } | null } };
  const code = ts.transpileModule(readFileSync("src/companion/DesktopCompanion.tsx", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  new Function("require", "exports", "window", code)(
    (name: string) => {
      if (name === "next/dynamic") return { default: () => mascot };
      if (name.includes("responsive-policy")) return { mobileQuery };
      if (name === "react/jsx-runtime") return { jsx: (type: unknown) => ({ type }) };
      if (name === "react") return {
        useSyncExternalStore: (listen: typeof subscribe, snapshot: () => boolean, snapshotOnServer: () => boolean) => {
          subscribe = listen;
          serverSnapshot = snapshotOnServer();
          return snapshot();
        },
      };
      assert.fail(`Unexpected eager import: ${name}`);
    },
    moduleRecord.exports,
    { matchMedia: (query: string) => {
      assert.equal(query, mobileQuery);
      return {
        matches: width < 800,
        addEventListener: (_name: string, callback: () => void) => listeners.add(callback),
        removeEventListener: (_name: string, callback: () => void) => listeners.delete(callback),
      };
    } },
  );
  assert.equal(moduleRecord.exports.default(), null);
  assert.equal(serverSnapshot, false, "No mascot markup is generated before the viewport is known");
  const cleanup = subscribe!(() => notified++);
  for (width of [320, 390, 767, 799]) assert.equal(moduleRecord.exports.default(), null);
  width = 800;
  listeners.forEach((callback) => callback());
  assert.equal(notified, 1);
  assert.equal(moduleRecord.exports.default()?.type, mascot);
  width = 1440;
  assert.equal(moduleRecord.exports.default()?.type, mascot);
  width = 390;
  listeners.forEach((callback) => callback());
  assert.equal(moduleRecord.exports.default(), null, "Returning to mobile removes the entire companion tree");
  cleanup();
  assert.equal(listeners.size, 0);
});
