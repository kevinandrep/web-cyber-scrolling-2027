import test from "node:test";
import assert from "node:assert/strict";
import { assetsReadyEvent, bindFirstVisitLoading, bootTimeoutEvent, firstVisitBootstrap, firstVisitKey, legacyFirstVisitKey, scenesReadyEvent } from "../src/components/first-visit-loading.ts";

function environment(mobile = true, stored = "", videoState = 2) {
  const html = { dataset: {} as Record<string, string> };
  const content = { inert: false };
  const storage = new Map<string, string>(stored ? [[firstVisitKey, stored]] : []);
  let next = 0;
  const timers = new Map<number, { callback: () => void; delay: number }>();
  const frames = new Map<number, () => void>();
  const media = Object.assign(new EventTarget(), { matches: mobile });
  let decode: () => void = () => {};
  const image = new Promise<void>((resolve) => { decode = resolve; });
  const video = Object.assign(new EventTarget(), { readyState: videoState, error: null, preload: "metadata" });
  const page = {
    documentElement: html, fonts: { ready: Promise.resolve() },
    querySelector: (selector: string) => selector === "[data-site-content]" ? content : selector === "[data-hero] video" ? video : { decode: () => image },
  };
  const view = Object.assign(new EventTarget(), {
    matchMedia: (query: string) => query.includes("max-width") ? media : { matches: false },
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => { storage.set(key, value); },
    },
    setTimeout: (callback: () => void, delay: number) => { const id = ++next; timers.set(id, { callback, delay }); return id; },
    clearTimeout: (id: number) => { timers.delete(id); },
    requestAnimationFrame: (callback: () => void) => { const id = ++next; frames.set(id, callback); return id; },
    cancelAnimationFrame: (id: number) => { frames.delete(id); },
  });
  function bootstrap() {
    new Function("matchMedia", "localStorage", "document", "setTimeout", "window", firstVisitBootstrap)(
      view.matchMedia, view.localStorage, page, view.setTimeout, view,
    );
  }
  function runTimer(delay: number) {
    const entry = Array.from(timers).find(([, timer]) => timer.delay === delay);
    assert.ok(entry, `Missing timer ${delay}`);
    timers.delete(entry[0]); entry[1].callback();
  }
  function paint() { const pending = Array.from(frames); frames.clear(); pending.forEach(([, callback]) => callback()); }
  return { html, content, storage, timers, frames, media, video, view, page, bootstrap, runTimer, paint, decode,
    bind: () => bindFirstVisitLoading(page as unknown as Document, view as unknown as Window) };
}

test("el arranque muestra el loading inicial y protege las recargas recordadas en móvil y escritorio", () => {
  for (const [mobile, stored] of [[true, ""], [true, "ready"], [false, ""], [false, "ready"]] as const) {
    const env = environment(mobile, stored);
    env.bootstrap();
    assert.equal(env.html.dataset.cyberBoot, !stored ? "loading" : "preparing");
    env.runTimer(15000);
    assert.equal(env.html.dataset.cyberBoot, undefined, "Even without hydration, the page is revealed");
    assert.equal(env.storage.size, stored ? 1 : 0);
  }
});

test("se conservan las visitas móviles ya recordadas al ampliar la precarga a escritorio", () => {
  const env = environment(false);
  env.storage.set(legacyFirstVisitKey, "ready");
  env.bootstrap();
  assert.equal(env.html.dataset.cyberBoot, "preparing");
  assert.equal(env.storage.get(firstVisitKey), "ready");
  assert.equal(env.timers.size, 1);
});

test("se espera al recorrido y al póster, se refresca GSAP y solo entonces se recuerda la visita", async () => {
  const env = environment();
  env.bootstrap();
  let refreshed = 0;
  env.view.addEventListener(assetsReadyEvent, () => refreshed++);
  const cleanup = env.bind();
  assert.equal(env.content.inert, true);
  env.view.dispatchEvent(new Event(scenesReadyEvent));
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(env.html.dataset.cyberBoot, "loading");
  env.decode();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(refreshed, 1);
  assert.equal(env.storage.size, 0);
  env.paint(); env.paint();
  assert.equal(env.html.dataset.cyberBoot, "leaving");
  assert.equal(env.content.inert, false);
  assert.equal(env.storage.get(firstVisitKey), "ready");
  env.runTimer(450);
  assert.equal(env.html.dataset.cyberBoot, undefined);
  cleanup();
});

test("la recuperación por tiempo agotado no guarda una carga incompleta ni bloquea la página", () => {
  for (const timeout of [12000, 15000]) {
    const env = environment();
    env.bootstrap();
    const cleanup = env.bind();
    env.runTimer(timeout);
    assert.equal(env.content.inert, false);
    assert.equal(env.storage.size, 0);
    if (timeout === 12000) env.runTimer(450);
    assert.equal(env.html.dataset.cyberBoot, undefined);
    cleanup();
  }
});

test("se tolera el montaje doble de React y cambiar de dimensiones mantiene la espera hasta estar listo", async () => {
  const env = environment();
  env.bootstrap();
  env.html.dataset.cyberScenes = "ready";
  const firstCleanup = env.bind();
  firstCleanup();
  assert.equal(env.html.dataset.cyberBoot, "loading");
  const cleanup = env.bind();
  env.media.matches = false;
  env.media.dispatchEvent(new Event("change"));
  assert.equal(env.content.inert, true);
  assert.equal(env.storage.size, 0);
  env.decode();
  await new Promise((resolve) => setImmediate(resolve));
  env.paint(); env.paint();
  assert.equal(env.storage.get(firstVisitKey), "ready");
  cleanup();
  assert.equal(env.html.dataset.cyberBoot, undefined);
  assert.equal(env.frames.size, 0);
  env.view.dispatchEvent(new Event(bootTimeoutEvent));
});

test("F5 en una visita recordada espera a GSAP sin repetir el loading completo", async () => {
  for (const mobile of [true, false]) {
    const env = environment(mobile, "ready");
    env.bootstrap();
    const cleanup = env.bind();
    env.decode();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(env.html.dataset.cyberBoot, "preparing");
    assert.equal(env.content.inert, true);
    env.view.dispatchEvent(new Event(scenesReadyEvent));
    env.paint(); env.paint();
    assert.equal(env.html.dataset.cyberBoot, "revealing");
    assert.equal(env.content.inert, false);
    env.runTimer(180);
    assert.equal(env.html.dataset.cyberBoot, undefined);
    cleanup();
  }
});

test("el primer cuadro del vídeo participa en la preparación sin esperar la descarga completa", async () => {
  const env = environment(true, "", 0);
  env.bootstrap();
  const cleanup = env.bind();
  env.view.dispatchEvent(new Event(scenesReadyEvent));
  env.decode();
  await new Promise((resolve) => setImmediate(resolve));
  env.paint(); env.paint();
  assert.equal(env.html.dataset.cyberBoot, "loading");
  assert.equal(env.video.preload, "auto");
  env.video.readyState = 2;
  env.video.dispatchEvent(new Event("loadeddata"));
  await new Promise((resolve) => setImmediate(resolve));
  env.paint(); env.paint();
  assert.equal(env.html.dataset.cyberBoot, "leaving");
  assert.equal(env.storage.get(firstVisitKey), "ready");
  assert.equal([...env.timers.values()].some(({ delay }) => delay === 2000), false);
  cleanup();
});

test("un vídeo lento o fallido permite mostrar la página con el póster y las animaciones listas", async () => {
  for (const failure of ["timeout", "error"]) {
    const env = environment(false, "ready", 0);
    env.bootstrap();
    const cleanup = env.bind();
    env.view.dispatchEvent(new Event(scenesReadyEvent));
    env.decode();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(env.html.dataset.cyberBoot, "preparing");
    if (failure === "timeout") env.runTimer(2000);
    else env.video.dispatchEvent(new Event("error"));
    await new Promise((resolve) => setImmediate(resolve));
    env.paint(); env.paint();
    assert.equal(env.html.dataset.cyberBoot, "revealing");
    assert.equal(env.content.inert, false);
    cleanup();
  }
});

test("la espera de una recarga también tiene recuperación si GSAP no llega a inicializarse", () => {
  const env = environment(true, "ready", 0);
  env.bootstrap();
  const cleanup = env.bind();
  env.runTimer(8000);
  assert.equal(env.content.inert, false);
  env.runTimer(180);
  assert.equal(env.html.dataset.cyberBoot, undefined);
  assert.equal(env.storage.get(firstVisitKey), "ready");
  assert.equal([...env.timers.values()].some(({ delay }) => delay === 2000), false);
  cleanup();
});

test("desmontar durante la espera del vídeo limpia eventos y permite un segundo montaje de React", async () => {
  const env = environment(true, "ready", 0);
  env.bootstrap();
  env.html.dataset.cyberScenes = "ready";
  const firstCleanup = env.bind();
  firstCleanup();
  const cleanup = env.bind();
  env.decode();
  env.video.dispatchEvent(new Event("canplay"));
  await new Promise((resolve) => setImmediate(resolve));
  env.paint(); env.paint();
  assert.equal(env.html.dataset.cyberBoot, "revealing");
  cleanup();
  assert.equal(env.frames.size, 0);
  assert.equal(env.content.inert, false);
  assert.equal(env.html.dataset.cyberBoot, undefined);
});
