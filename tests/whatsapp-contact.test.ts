import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement, type ComponentType } from "react";
import ts from "typescript";
import * as footerContent from "../src/home/footer-content.ts";

const require = createRequire(import.meta.url);

function loadComponent(file: string, dependencies: Record<string, unknown>) {
  const moduleRecord = { exports: {} as Record<string, ComponentType<Record<string, unknown>>> };
  const code = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  new Function("require", "exports", code)((name: string) => dependencies[name] ?? require(name), moduleRecord.exports);
  return moduleRecord.exports;
}

const whatsapp = loadComponent("src/components/WhatsAppLink.tsx", {
  "../home/footer-content": footerContent,
});
const contact = loadComponent("src/home/Contacto.tsx", {
  "../components/WhatsAppLink": whatsapp,
  "./footer-content": footerContent,
  "./contacto.module.css": { default: {} },
});

test("los botones de consulta abren el chat del número institucional con el prefijo de Perú", () => {
  const html = renderToStaticMarkup(createElement(whatsapp.default, { className: "contact-action" }, "Consultar admisiones"));
  assert.match(html, /href="https:\/\/wa\.me\/51986875500"/);
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.match(html, /class="contact-action"/);
  assert.match(html, />Consultar admisiones<\/a>/);
});

test("contacto conserva su destino de navegación y ofrece WhatsApp sin formulario ni confirmación de envío", () => {
  const html = renderToStaticMarkup(createElement(contact.Contacto));
  assert.match(html, /id="contacto"/);
  assert.match(html, /986 875 500/);
  assert.match(html, /href="https:\/\/wa\.me\/51986875500"/);
  assert.match(html, /Escríbenos por WhatsApp/);
  assert.doesNotMatch(html, /<form|<input|<textarea|role="dialog"|mailto:|tel:/);
});
