import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import * as messages from "../src/companion/messages.ts";
import * as speech from "../src/companion/speech.ts";

test("el diálogo cambia según la sección realmente pintada, ignora capas transparentes y se oculta con control manual", () => {
  const main = { tagName: "MAIN" };
  class Scene {
    tagName = "SECTION";
    id = "";
    parentElement = main;
    dataset: { robotContext: string };
    opacity = 1;
    constructor(context: string) { this.dataset = { robotContext: context }; }
    closest(selector: string) {
      if (selector === "main") return main;
      if (selector.includes("data-robot-context")) return this;
      return null;
    }
  }
  const inicial = new Scene("inicial");
  const talleres = new Scene("talleres");
  const invisible = new Scene("himno");
  invisible.opacity = 0;
  let boundary = 200;
  const document = {
    activeElement: null,
    hidden: false,
    querySelector: () => null,
    elementsFromPoint: (x: number) => [invisible, x < boundary ? talleres : inicial],
  };
  type BubbleApi = { update: (time: number, x: number, top: number, height: number, ceiling: number, flying: boolean, manual: boolean) => void; destroy: () => void };
  const moduleRecord = { exports: {} as {
    readSpeechContext: (x: number, y: number, ceiling: number, current: messages.SpeechContext | null) => messages.SpeechContext | null;
    RobotSpeech: new (bubble: unknown, random: () => number) => BubbleApi;
  } };
  const code = ts.transpileModule(readFileSync("src/companion/speech-dom.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function("require", "exports", "document", "getComputedStyle", "innerWidth", "innerHeight", code)(
    (name: string) => name === "./messages" ? messages : speech, moduleRecord.exports, document,
    (element: Scene) => ({ opacity: String(element.opacity), display: "block", visibility: "visible" }), 1000, 800,
  );
  const { readSpeechContext, RobotSpeech } = moduleRecord.exports;
  assert.equal(readSpeechContext(900, 600, 100, null), "inicial");
  boundary = 800;
  assert.equal(readSpeechContext(900, 600, 100, "inicial"), "talleres", "The dominant section wins even if the robot is still over the outgoing campus");
  boundary = 200;
  const bubble = { hidden: true, textContent: "", offsetWidth: 240, offsetHeight: 70, dataset: {} as Record<string, string>, style: { transform: "", setProperty() {} } };
  const dialogue = new RobotSpeech(bubble, () => 0.5);
  dialogue.update(0, 900, 500, 124, 100, false, false);
  assert.equal(bubble.hidden, true);
  dialogue.update(18, 900, 500, 124, 100, false, false);
  assert.equal(bubble.hidden, false);
  assert.ok(messages.robotMessages.inicial.includes(bubble.textContent as typeof messages.robotMessages.inicial[number]));
  assert.match(bubble.style.transform, /translate3d/);
  boundary = 800;
  dialogue.update(18.3, 900, 500, 124, 100, false, false);
  assert.equal(bubble.hidden, true, "Changing the painted section hides the old message");
  dialogue.update(41, 900, 500, 124, 100, false, false);
  assert.equal(bubble.hidden, false);
  assert.ok(messages.robotMessages.talleres.includes(bubble.textContent as typeof messages.robotMessages.talleres[number]));
  dialogue.update(41.1, 900, 500, 124, 100, false, true);
  assert.equal(bubble.hidden, true, "Manual movement hides the bubble without waiting for another scene scan");
  dialogue.destroy();
  assert.equal(bubble.hidden, true);
});
