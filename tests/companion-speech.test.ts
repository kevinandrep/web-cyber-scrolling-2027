import test from "node:test";
import assert from "node:assert/strict";
import { robotMessages, speechSection } from "../src/companion/messages.ts";
import { bubblePosition, dominantSpeechContext, SpeechSchedule } from "../src/companion/speech.ts";

test("el primer mensaje espera entre cinco y diez segundos, dura siete segundos y no repite la frase anterior", () => {
  const speech = new SpeechSchedule(robotMessages, () => 0.5);
  assert.equal(speech.update(0, "inicio"), null);
  assert.equal(speech.update(7.49, "inicio"), null);
  const first = speech.update(7.5, "inicio");
  assert.ok(robotMessages.inicio.includes(first as typeof robotMessages.inicio[number]));
  assert.equal(speech.update(14.49, "inicio"), first);
  assert.equal(speech.update(14.5, "inicio"), null);
  assert.equal(speech.update(40, "inicio"), null);
  const second = speech.update(45.5, "inicio");
  assert.ok(second);
  assert.notEqual(second, first);
});

test("cambiar la sección dominante oculta el globo y espera antes de hablar de la nueva sección", () => {
  const speech = new SpeechSchedule(robotMessages, () => 0.5);
  speech.update(0, "inicial");
  assert.ok(speech.update(18, "inicial"));
  assert.equal(speech.update(19, "talleres"), null);
  assert.equal(speech.update(25, "talleres"), null);
  const next = speech.update(41, "talleres");
  assert.ok(robotMessages.talleres.includes(next as typeof robotMessages.talleres[number]));
});

test("el control manual oculta el texto inmediatamente y retrasa los siguientes mensajes", () => {
  const speech = new SpeechSchedule(robotMessages, () => 0.5);
  speech.update(0, "servicios");
  assert.ok(speech.update(18, "servicios"));
  speech.interrupt(19);
  assert.equal(speech.update(19, "servicios"), null);
  assert.equal(speech.update(27.49, "servicios"), null);
  assert.ok(speech.update(27.5, "servicios"));
  assert.equal(speech.update(80, "servicios", false, true), null);
  assert.equal(speech.update(88.49, "servicios"), null);
  assert.ok(speech.update(88.5, "servicios"));
});

test("los nuevos rangos respetan sus extremos y la duración visible es fija para cualquier aleatoriedad", () => {
  for (const random of [0, 0.5, 0.999999]) {
    const speech = new SpeechSchedule(robotMessages, () => random);
    speech.update(0, "inicio");
    const firstAt = 5 + random * 5;
    assert.equal(speech.update(firstAt - 0.001, "inicio"), null);
    const first = speech.update(firstAt, "inicio");
    assert.ok(first);
    assert.equal(speech.update(firstAt + 6.999, "inicio"), first);
    assert.equal(speech.update(firstAt + 7, "inicio"), null);
    const manualAt = firstAt + 8;
    speech.interrupt(manualAt);
    const resumeAt = manualAt + 6 + random * 5;
    assert.equal(speech.update(resumeAt - 0.001, "inicio"), null);
    assert.ok(speech.update(resumeAt, "inicio"));
  }
});

test("las escenas ocultas o ausentes no hablan y los mensajes de vuelo se retiran al aterrizar", () => {
  const speech = new SpeechSchedule(robotMessages, () => 0.1);
  speech.update(0, "complejo");
  const flying = speech.update(18, "complejo", true);
  assert.ok(robotMessages.vuelo.includes(flying as typeof robotMessages.vuelo[number]));
  assert.equal(speech.update(19, "complejo", false), null);
  assert.equal(speech.update(20, null), null);
  assert.equal(speech.update(100, null), null);
});

test("predomina la sección que cubre más pantalla y las sedes y páginas del himno conservan su contexto", () => {
  assert.equal(dominantSpeechContext(new Map([["sedes", 7], ["talleres", 15]]), "sedes"), "talleres");
  assert.equal(dominantSpeechContext(new Map([["sedes", 11.9], ["talleres", 12]]), "sedes"), "sedes");
  assert.equal(dominantSpeechContext(new Map(), "inicio"), null);
  assert.equal(speechSection("inicial"), "sedes");
  assert.equal(speechSection("primaria"), "sedes");
  assert.equal(speechSection("secundaria"), "sedes");
  assert.equal(speechSection("himno"), "institucion");
  assert.ok(robotMessages.historia.includes("Nuestra historia comenzó en 2013."));
});

test("el globo y su rabillo siguen al robot sin salirse del viewport ni tapar el header", () => {
  for (const x of [20, 160, 310]) {
    for (const top of [120, 400, 650]) {
      const position = bubblePosition(x, top, 92, 230, 70, 330, 720, 100);
      assert.ok(position.left >= 12);
      assert.ok(position.left + 230 <= 318);
      assert.ok(position.top >= 100);
      assert.ok(position.top + 70 <= 708);
      assert.ok(position.tail >= 20 && position.tail <= 210);
    }
  }
  assert.equal(bubblePosition(150, 120, 92, 230, 70, 330, 720, 100).below, true);
  assert.equal(bubblePosition(150, 400, 92, 230, 70, 330, 720, 100).below, false);
});
