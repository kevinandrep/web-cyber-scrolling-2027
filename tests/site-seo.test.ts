import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import ts from "typescript";
import * as configuration from "../src/lib/site-config.ts";
import { buildSchoolSchema, serializeJsonLd } from "../src/lib/school-schema.ts";
import { locales } from "../src/home/content.ts";
import { footerContact, footerSocials } from "../src/home/footer-content.ts";

function load(file: string, environment: Record<string, string | undefined> = {}) {
  const exports: Record<string, (...args: never[]) => unknown> = {};
  const code = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function("require", "exports", "process", code)(() => configuration, exports, { env: environment });
  return exports;
}

const official = { SITE_URL: "https://colegio.example", SEARCH_INDEXING: "true", NODE_ENV: "production" };

test("solo el dominio configurado y una publicación autorizada habilitan la indexación", () => {
  assert.equal(configuration.createSiteConfig(official).indexable, true);
  for (const overrides of [{ SEARCH_INDEXING: "false" }, { NODE_ENV: "development" }, { VERCEL_ENV: "preview" }]) {
    assert.equal(configuration.createSiteConfig({ ...official, ...overrides }).indexable, false);
  }
  assert.equal(configuration.createSiteConfig({}).indexable, false);
  assert.equal(configuration.createSiteConfig({}).url?.href, "https://corporacioncyber.edu.pe/");
  for (const SITE_URL of ["http://colegio.example", "https://user:password@colegio.example", "https://colegio.example/blog", "https://colegio.example/?token=value"]) {
    assert.throws(() => configuration.createSiteConfig({ SITE_URL }));
  }
});

test("los metadatos usan el dominio oficial y una imagen absoluta al compartir enlaces", () => {
  const build = load("src/lib/site-metadata.ts").buildSiteMetadata as (environment: Record<string, string | undefined>) => Record<string, unknown>;
  const metadata = build(official);
  assert.deepEqual(metadata.alternates, { canonical: "https://colegio.example/" });
  assert.deepEqual(metadata.robots, { index: true, follow: true });
  assert.match(String(metadata.title), /Cyber.*Huancayo/);
  const social = metadata.openGraph as { images: { url: string; width: number; height: number }[] };
  assert.deepEqual(social.images[0], {
    url: "https://colegio.example/social/cyber-huancayo.png", width: 1200, height: 630,
    alt: "Corporación Educativa Cyber en Huancayo: inicial, primaria y secundaria",
  });
  assert.ok(existsSync("public" + configuration.siteIdentity.socialImage));
  const temporary = build({ NODE_ENV: "production" });
  assert.deepEqual(temporary.alternates, { canonical: "https://corporacioncyber.edu.pe/" });
  assert.deepEqual(temporary.robots, { index: false, follow: true });
});

test("el sitemap contiene una página real y las vistas previas no anuncian un sitemap de producción", () => {
  assert.deepEqual(load("src/app/sitemap.ts", official).default(), [{ url: "https://colegio.example/" }]);
  assert.deepEqual(load("src/app/sitemap.ts", {}).default(), []);
  assert.deepEqual(load("src/app/sitemap.ts", { SEARCH_INDEXING: "true", NODE_ENV: "production" }).default(), [{ url: "https://corporacioncyber.edu.pe/" }]);
  const robots = load("src/app/robots.ts", official).default() as { rules: unknown; sitemap: string };
  assert.equal(robots.sitemap, "https://colegio.example/sitemap.xml");
  assert.deepEqual(robots.rules, { userAgent: "*", allow: "/" });
  const preview = load("src/app/robots.ts", { ...official, VERCEL_ENV: "preview" }).default() as Record<string, unknown>;
  assert.equal(preview.sitemap, undefined);
});

test("los datos estructurados describen las tres sedes con sus direcciones reales y sin valoraciones inventadas", () => {
  const graph = buildSchoolSchema(new URL(official.SITE_URL), {
    name: configuration.siteIdentity.name, telephone: footerContact.telephone,
    email: footerContact.email, socials: footerSocials.map(({ href }) => href), locations: locales,
  });
  const json = JSON.stringify(graph);
  for (const location of locales) assert.ok(json.includes(location.direccion));
  assert.equal(graph["@graph"].filter((entry) => entry["@type"] === "School").length, 3);
  assert.ok(json.includes("+51986875500"));
  assert.doesNotMatch(json, /aggregateRating|ratingValue|reviewCount/);
  const unsafe = { name: "</script><script>alert(1)</script>" };
  const serialized = serializeJsonLd(unsafe);
  assert.ok(!serialized.includes("<"));
  assert.deepEqual(JSON.parse(serialized), unsafe);
});
