import test from "node:test";
import assert from "node:assert/strict";
import { lockPageScroll } from "../src/lib/scroll-lock.ts";

test("abrir una ventana bloquea el scroll y al cerrar restaura los estilos originales", () => {
  const root = { overflow: "auto", scrollbarGutter: "", overscrollBehavior: "contain" };
  const body = { overflow: "visible" };
  const page = { documentElement: { style: root }, body: { style: body } } as unknown as Document;
  const unlock = lockPageScroll(page);
  assert.equal(root.overflow, "hidden");
  assert.equal(body.overflow, "hidden");
  assert.equal(root.scrollbarGutter, "stable");
  unlock();
  unlock();
  assert.deepEqual(root, { overflow: "auto", scrollbarGutter: "", overscrollBehavior: "contain" });
  assert.equal(body.overflow, "visible");
});

test("cerrar una ventana no libera el fondo si otra ventana todavía lo tiene bloqueado", () => {
  const root = { overflow: "", scrollbarGutter: "", overscrollBehavior: "" };
  const body = { overflow: "" };
  const page = { documentElement: { style: root }, body: { style: body } } as unknown as Document;
  const first = lockPageScroll(page);
  const second = lockPageScroll(page);
  first();
  assert.equal(root.overflow, "hidden");
  assert.equal(body.overflow, "hidden");
  second();
  assert.equal(root.overflow, "");
  assert.equal(body.overflow, "");
});
