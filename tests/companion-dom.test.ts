import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import * as physics from "../src/companion/physics.ts";

test("el mundo HTML reconoce contenedores anchos, tarjetas e imágenes y descarta superficies ocultas", () => {
  class Surface {
    tagName: string;
    textContent: string;
    hidden: boolean;
    x: number;
    y: number;
    width: number;
    constructor(tag: string, x: number, y: number, width: number, hidden = false) {
      this.x = x;
      this.y = y;
      this.width = width;
      this.tagName = tag;
      this.textContent = tag;
      this.hidden = hidden;
    }
    matches(selector: string) { return selector.split(",").some((part) => part.trim().toUpperCase() === this.tagName); }
    closest() { return this.hidden ? this : null; }
    contains(element: Surface) { return element === this; }
    hasAttribute() { return false; }
    getAttribute() { return null; }
    getBoundingClientRect() { return { left: this.x, right: this.x + this.width, top: this.y, bottom: this.y + 100, width: this.width, height: 100 }; }
  }
  const surfaces = [new Surface("DIV", 0, 220, 1000), new Surface("ARTICLE", 40, 340, 360), new Surface("IMG", 500, 470, 350), new Surface("DIV", 20, 600, 500, true)];
  const document = {
    querySelector: () => null,
    querySelectorAll: (selector: string) => {
      if (!selector.includes("main ")) return [];
      assert.ok(selector.includes("main div") && selector.includes("main img") && selector.includes("main video"));
      return surfaces;
    },
    elementFromPoint: (x: number, y: number) => surfaces.find((element) => y >= element.y && y < element.y + 100 && x >= element.x && x <= element.x + element.width),
  };
  const moduleRecord = { exports: {} as { readWorld: (height: number) => { platforms: { kind?: string; left: number; right: number; y: number }[] } } };
  const code = ts.transpileModule(readFileSync("src/companion/dom-world.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function("require", "exports", "document", "getComputedStyle", "innerWidth", "innerHeight", code)(
    () => physics, moduleRecord.exports, document,
    () => ({ display: "grid", visibility: "visible", opacity: "1", backgroundColor: "rgb(255, 255, 255)", backgroundImage: "none", borderTopWidth: "0" }), 1000, 800,
  );
  const { platforms } = moduleRecord.exports.readWorld(92);
  assert.equal(platforms.length, 4, "Floor plus three visible non-text containers should be available");
  assert.equal(platforms.filter(({ kind }) => kind === "container").length, 3);
  assert.ok(platforms.some(({ left, right, y }) => left === 10 && right === 990 && y === 220), "A container spanning the entire viewport is a valid destination");
  assert.ok(!platforms.some(({ y }) => y === 600), "Hidden scenes cannot be destinations");
});
