import test from "node:test";
import assert from "node:assert/strict";
import { footerContact, footerNavigation, footerSocials } from "../src/home/footer-content.ts";

test("el footer dirige a los cuatro perfiles institucionales proporcionados", () => {
  assert.deepEqual(footerSocials.map(({ href }) => href), [
    "https://www.facebook.com/Corporacion.Educativa.Cyber",
    "https://www.youtube.com/@corporacioneducativacyber",
    "https://www.tiktok.com/@corporacion.cyber",
    "https://www.instagram.com/corporacion_cyber/",
  ]);
  assert.equal(new Set(footerSocials.map(({ icon }) => icon)).size, 4);
});

test("el footer conserva el contacto institucional, los derechos y el crédito de GitHub", () => {
  assert.equal(footerContact.email, "administracion@corporacioncyber.edu.pe");
  assert.equal(footerContact.phone.replaceAll(" ", ""), footerContact.telephone.slice(3));
  assert.equal(footerContact.address, "Jr. San Fernando 154, Huancayo, Perú");
  assert.equal(footerContact.github, "https://github.com/" + footerContact.developer);
  assert.equal(footerContact.copyright, "© 2025 Corporación Cyber. Todos los derechos reservados.");
  assert.ok(footerNavigation.some(([, id]) => id === "inicio"));
  assert.ok(footerNavigation.some(([, id]) => id === "documentos"));
  assert.ok(footerNavigation.some(([, id]) => id === "contacto"));
});
