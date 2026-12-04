import test from "node:test";
import assert from "node:assert/strict";
import { activePinnedSection, activeVisibleSection, getSectionDestination, registerSectionNavigation, timelineScrollPosition } from "../src/lib/section-navigation.ts";

test("los enlaces fijados apuntan al momento visible del recorrido y actualizan sus posiciones", () => {
  let start = 100;
  const unregister = registerSectionNavigation("talleres", () => ({ start, end: start + 1000, target: timelineScrollPosition(start, start + 1000, 3, 10) }));
  assert.equal(getSectionDestination("talleres")?.target, 400);
  start = 200;
  assert.equal(getSectionDestination("talleres")?.target, 500);
  unregister();
  assert.equal(getSectionDestination("talleres"), null);
});

test("el menu distingue sedes y talleres aunque compartan el mismo escenario fijado", () => {
  const removeSedes = registerSectionNavigation("sedes", () => ({ start: 100, end: 500, target: 150 }));
  const removeTalleres = registerSectionNavigation("talleres", () => ({ start: 500, end: 1000, target: 600 }));
  assert.equal(activePinnedSection(499, ["sedes", "talleres"]), "sedes");
  assert.equal(activePinnedSection(500, ["sedes", "talleres"]), "talleres");
  assert.equal(activePinnedSection(999, ["sedes", "talleres"]), "talleres");
  assert.equal(activePinnedSection(1000, ["sedes", "talleres"]), null);
  removeSedes(); removeTalleres();
});

test("documentos resalta Institucion y limpiar un registro antiguo no elimina su reemplazo", () => {
  const old = registerSectionNavigation("documentos", () => ({ start: 1, end: 2, target: 1 }));
  const current = registerSectionNavigation("documentos", () => ({ start: 100, end: 200, target: 120, activeId: "institucion" }));
  old();
  assert.equal(getSectionDestination("documentos")?.target, 120);
  assert.equal(activePinnedSection(150, ["institucion"]), "institucion");
  current();
});

test("las secciones normales se detectan bajo el header y los tiempos fuera de rango se limitan", () => {
  assert.equal(activeVisibleSection([{ id: "noticias", top: -10, bottom: 200 }, { id: "contacto", top: 200, bottom: 600 }], 160), "noticias");
  assert.equal(activeVisibleSection([{ id: "contacto", top: 150, bottom: 600 }], 160), "contacto");
  assert.equal(activeVisibleSection([{ id: "contacto", top: 200, bottom: 600 }], 160), null);
  assert.equal(timelineScrollPosition(100, 500, -1, 10), 100);
  assert.equal(timelineScrollPosition(100, 500, 20, 10), 500);
  assert.equal(timelineScrollPosition(100, 500, 5, 0), 100);
});
