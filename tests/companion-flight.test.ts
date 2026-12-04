import test from "node:test";
import assert from "node:assert/strict";
import { flightPosition, idleDuration, randomDestination } from "../src/companion/flight.ts";

test("los destinos aleatorios incluyen todos los contenedores, sin limitarse al texto más cercano", () => {
  const platforms = [
    { id: "floor", left: 0, right: 1000, y: 700 },
    { id: "heading", left: 100, right: 300, y: 400, kind: "text" as const },
    { id: "photo", left: 500, right: 900, y: 200, kind: "container" as const },
    { id: "card", left: 20, right: 300, y: 500, kind: "container" as const },
  ];
  const destinations = Array.from({ length: 70 }, (_, index) => randomDestination(platforms, "floor", () => index / 70).id);
  assert.deepEqual(new Set(destinations), new Set(["heading", "photo", "card"]));
  assert.ok(destinations.filter((id) => id === "photo").length > destinations.filter((id) => id === "heading").length);
  assert.notEqual(randomDestination(platforms, "photo", () => 0.5).id, "photo");
  assert.equal(randomDestination([platforms[0]], "floor", () => 0.5).id, "floor");
});

test("el vuelo tiene despegue y aterrizaje suaves y respeta el espacio del encabezado", () => {
  const start = { x: 100, y: 700 };
  const target = { x: 800, y: 300 };
  assert.deepEqual(flightPosition(start, target, 0, 200), start);
  assert.deepEqual(flightPosition(start, target, 1, 200), target);
  const departure = flightPosition(start, target, 0.01, 200);
  const arrival = flightPosition(start, target, 0.99, 200);
  assert.ok(departure.x - start.x < 0.1);
  assert.ok(target.x - arrival.x < 0.1);
  let previousX = start.x;
  for (let step = 1; step <= 100; step++) {
    const position = flightPosition(start, target, step / 100, 200);
    assert.ok(position.x >= previousX);
    assert.ok(position.y >= 200);
    previousX = position.x;
  }
});

test("los descansos duran entre diez y veinte segundos para que predomine idle", () => {
  assert.equal(idleDuration(() => 0), 10);
  assert.equal(idleDuration(() => 0.5), 15);
  assert.equal(idleDuration(() => 1), 20);
});
