import test from "node:test";
import { serviceVisuals } from "../src/home/service-visuals.ts";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  consultaTexto,
  motivos,
  locales,
  sedes,
  servicios,
  talleres,
} from "../src/home/content.ts";

test("la portada presenta los diez talleres en el orden institucional", () => {
  assert.deepEqual(
    talleres.map((taller) => taller.nombre),
    [
      "Ballet",
      "Marinera",
      "Ajedrez",
      "Basket",
      "Karate",
      "Dibujo y pintura",
      "Voley",
      "Danza Moderna",
      "Violín",
      "Natación",
    ],
  );
});

test("el recorrido de servicios contiene seis tarjetas con descripción", () => {
  assert.equal(new Set(servicios.map(([nombre]) => nombre)).size, 6);
  assert.ok(servicios.every(([, descripcion]) => descripcion.length > 0));
});

test("cada taller del recorrido tiene una fotografía local", () => {
  for (const taller of talleres)
    assert.ok(existsSync("public/talleres/" + taller.foto + ".webp"));
});

test("la consulta descargada conserva la sede y el motivo elegidos", () => {
  const datos = new FormData();
  datos.set("motivo", motivos[1]);
  datos.set("sede", sedes[2]);
  assert.match(consultaTexto(datos), /motivo: Admisiones\nsede: Santivañez/);
});

test("el complejo deportivo tiene un motivo independiente de las tres sedes", () => {
  assert.equal(sedes.length, 3);
  assert.ok(motivos.includes("Piscina"));
});

test("las tres sedes tienen su nombre y fotografía correspondientes", () => {
  assert.deepEqual(sedes, ["Calmell del Solar", "San Fernando", "Santivañez"]);
  assert.deepEqual(locales.map((local) => local.nombre), [...sedes]);
  for (const local of locales) assert.ok(existsSync("public" + local.imagen));
});

test("cada local presenta el nivel educativo correspondiente y una descripci\u00f3n", () => {
  assert.deepEqual(locales.map(({ nivel }) => nivel), ["Inicial", "Primaria", "Secundaria"]);
  assert.ok(locales.every(({ descripcion }) => descripcion.length > 100));
});

test("cada taller tiene una descripcion propia y una categoria", () => {
  assert.equal(new Set(talleres.map(({ descripcion }) => descripcion)).size, talleres.length);
  assert.ok(talleres.every(({ descripcion, categoria }) => descripcion.length > 60 && categoria.length > 0));
});

test("cada servicio tiene un icono propio y una etiqueta visual", () => {
  assert.equal(serviceVisuals.length, servicios.length);
  assert.equal(new Set(serviceVisuals.map(({ icon }) => icon)).size, servicios.length);
  assert.ok(serviceVisuals.every(({ label, accent }) => label.length > 0 && /^#[a-f0-9]{6}$/i.test(accent)));
});

test("cada servicio utiliza su fotografia local correspondiente", () => {
  assert.deepEqual(serviceVisuals.map(({ image }) => image), [
    "/servicios/aulas-audiovisuales.webp",
    "/servicios/monitoreo-camaras.webp",
    "/servicios/circulo-estudios.webp",
    "/servicios/plataforma-virtual.webp",
    "/servicios/psicologia.webp",
    "/servicios/compendios.webp",
  ]);
  for (const { image } of serviceVisuals) assert.ok(existsSync("public" + image));
});
