import test from "node:test";
import assert from "node:assert/strict";
import { pageCurlFrame } from "../src/home/page-curl.ts";

test("la hoja empieza completa y termina fuera del borde sin cortes de opacidad", () => {
  const start = pageCurlFrame(0);
  const end = pageCurlFrame(1);
  assert.ok(start.edgeTop > 1 && start.edgeBottom > 1);
  assert.ok(end.edgeTop < 0 && end.edgeBottom < 0);
  assert.equal(start.opacity, 0);
  assert.ok(end.opacity < 0.000001);
  assert.deepEqual(pageCurlFrame(-1), start);
  assert.deepEqual(pageCurlFrame(2), end);
});

test("la curva es continua con scroll muy lento, sin cambios de capa a mitad del giro", () => {
  let previous = pageCurlFrame(0);
  for (let step = 1; step <= 1000; step++) {
    const frame = pageCurlFrame(step / 1000);
    assert.ok(Math.abs(frame.edgeTop - previous.edgeTop) < 0.005);
    assert.ok(Math.abs(frame.edgeBottom - previous.edgeBottom) < 0.005);
    assert.ok(Math.abs(frame.opacity - previous.opacity) < 0.005);
    assert.ok(frame.opacity >= 0 && frame.opacity <= 1);
    for (const path of [frame.clip, frame.back, frame.edge, frame.shadow, frame.frontShade]) assert.ok(!/NaN|Infinity/.test(path));
    previous = frame;
  }
});

test("el borde del contenido y el reverso comparten la misma curva y funcionan al invertir el scroll", () => {
  for (const progress of [0.1, 0.25, 0.5, 0.75, 0.9]) {
    const frame = pageCurlFrame(progress);
    assert.ok(frame.back.startsWith(frame.edge));
    assert.ok(frame.frontShade.startsWith(frame.edge));
    assert.ok(frame.shadow.startsWith(frame.edge));
    assert.notEqual(frame.edgeTop, frame.edgeBottom);
    assert.deepEqual(pageCurlFrame(progress), frame);
  }
});
