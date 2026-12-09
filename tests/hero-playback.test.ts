import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { mobileQuery } from "../src/lib/responsive-policy.ts";

test("el vídeo se pausa al salir del hero, retoma al volver y no fuerza cálculos de estilo durante el scroll", () => {
  let effect: (() => (() => void) | void) | undefined;
  let intersection: ((entries: { isIntersecting: boolean }[]) => void) | undefined;
  let mutation: (() => void) | undefined;
  let plays = 0;
  let pauses = 0;
  let phase = "reading";
  const sources: Record<string, unknown>[] = [];
  const hero = { style: { visibility: "visible" }, getAttribute: () => phase };
  const video = {
    paused: true, muted: false, closest: () => hero,
    play: () => { plays++; video.paused = false; return Promise.resolve(); },
    pause: () => { pauses++; video.paused = true; },
  };
  let reference = 0;
  const media = new EventTarget();
  Object.assign(media, { matches: false });
  const page = Object.assign(new EventTarget(), { hidden: false });
  class IntersectionObserver {
    constructor(callback: typeof intersection) { intersection = callback; }
    observe() {}
    disconnect() {}
  }
  class MutationObserver {
    constructor(callback: () => void) { mutation = callback; }
    observe() {}
    disconnect() {}
  }
  const moduleRecord = { exports: {} as { default: () => unknown } };
  const code = ts.transpileModule(readFileSync("src/home/HeroVideo.tsx", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  new Function("require", "exports", "matchMedia", "document", "IntersectionObserver", "MutationObserver", "getComputedStyle", code)(
    (name: string) => {
      if (name === "react") return {
        useEffect: (callback: typeof effect) => { effect = callback; },
        useRef: (value: unknown) => ({ current: reference++ === 0 ? video : value }),
        useState: (value: unknown) => [value, () => {}],
      };
      if (name === "react/jsx-runtime") {
        const jsx = (type: string, props: Record<string, unknown>) => { if (type === "source") sources.push(props); return null; };
        return { jsx, jsxs: jsx };
      }
      if (name === "./hero-media") return { heroMedia: { poster: "/poster.webp", video: "/video.webm", mobileVideo: "/video-mobile.mp4" } };
      if (name === "../lib/responsive-policy") return { mobileQuery };
      return { default: {} };
    }, moduleRecord.exports, () => media, page, IntersectionObserver, MutationObserver,
    () => { assert.fail("Playback must not force style calculations on every animation frame"); },
  );
  moduleRecord.exports.default();
  assert.deepEqual(sources, [
    { src: "/video-mobile.mp4", type: "video/mp4", media: mobileQuery },
    { src: "/video.webm", type: "video/webm" },
  ], "Only mobile viewports select the lighter source; desktop retains its original video");
  const cleanup = effect!();
  intersection!([{ isIntersecting: true }]);
  assert.equal(plays, 1);
  phase = "transition";
  mutation!();
  assert.equal(pauses, 1);
  for (let frame = 0; frame < 100; frame++) mutation!();
  assert.equal(pauses, 1, "Already paused videos do not repeatedly call pause");
  phase = "dormant";
  mutation!();
  assert.equal(plays, 1);
  phase = "reading";
  mutation!();
  assert.equal(plays, 2);
  page.hidden = true;
  page.dispatchEvent(new Event("visibilitychange"));
  assert.equal(video.paused, true);
  cleanup?.();
});
