import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import * as geometry from "../src/home/page-curl.ts";

test("el giro no clona HTML, no reconstruye capas ni mide layout mientras se recorre el scroll", () => {
  let created = 0;
  let measured = 0;
  class Element {
    tagName: string;
    children: Element[] = [];
    parentElement: Element | null = null;
    attributes = new Map<string, string>();
    style: Record<string, string> = { clipPath: "", opacity: "1", visibility: "visible" };
    width = 1100;
    constructor(tag: string) { this.tagName = tag; }
    get offsetWidth() { measured++; return this.width; }
    get offsetHeight() { measured++; return 600; }
    get offsetLeft() { measured++; return 0; }
    get offsetTop() { measured++; return 0; }
    setAttribute(name: string, value: string) { this.attributes.set(name, value); }
    append(...elements: Element[]) { for (const element of elements) { element.parentElement = this; this.children.push(element); } }
    remove() { if (this.parentElement) this.parentElement.children = this.parentElement.children.filter((element) => element !== this); this.parentElement = null; }
    cloneNode() { assert.fail("The transition must never clone live page content"); }
    querySelectorAll() { assert.fail("The transition must not traverse text, icons or audio to make snapshots"); }
  }
  const host = new Element("ol");
  const page = new Element("li");
  const audio = new Element("audio");
  audio.setAttribute("src", "/institucion/himno.mp3");
  const control = new Element("button");
  page.append(audio, control);
  host.append(page);
  const listeners = new Map<string, () => void>();
  const moduleRecord = { exports: {} as { CurledPage: new (page: unknown, classes: unknown) => { render: (progress: number) => void; destroy: () => void } } };
  const code = ts.transpileModule(readFileSync("src/home/curled-page.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function("require", "exports", "document", "window", "getComputedStyle", code)(
    () => geometry, moduleRecord.exports,
    { createElementNS: (_namespace: string, tag: string) => { created++; return new Element(tag); } },
    { addEventListener: (name: string, callback: () => void) => listeners.set(name, callback), removeEventListener: (name: string) => listeners.delete(name) },
    (element: Element) => ({ opacity: element.style.opacity, zIndex: "4" }),
  );
  const curl = new moduleRecord.exports.CurledPage(page, { layer: "layer", paper: "paper", edge: "edge" });
  assert.ok(created <= 20, "The complete overlay has a small fixed number of SVG nodes");
  const initialNodes = created;
  const initialMeasurements = measured;
  const layer = host.children[1];
  for (let step = 1; step <= 1000; step++) curl.render(step / 1000);
  assert.equal(created, initialNodes);
  assert.equal(measured, initialMeasurements);
  assert.equal(page.style.visibility, "hidden");
  for (let step = 999; step > 0; step--) curl.render(step / 1000);
  assert.equal(created, initialNodes, "Reversing the scroll must reuse the exact same overlay");
  assert.equal(host.children[1], layer);
  assert.equal(page.style.visibility, "visible");
  assert.deepEqual(page.children, [audio, control]);
  assert.equal(audio.attributes.get("src"), "/institucion/himno.mp3");
  curl.render(0);
  assert.equal(page.style.clipPath, "");
  assert.equal(page.style.visibility, "visible");
  assert.equal(layer.style.opacity, "0");
  page.width = 850;
  listeners.get("resize")!();
  assert.equal(layer.style.width, "850px");
  curl.destroy();
  assert.equal(host.children.length, 1);
  assert.equal(listeners.size, 0);
});
