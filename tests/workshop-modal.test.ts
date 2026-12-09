import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createElement, type ComponentType, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { talleres } from "../src/home/content.ts";
import * as details from "../src/home/workshop-details.ts";
import * as footerContent from "../src/home/footer-content.ts";

const require = createRequire(import.meta.url);
type Props = Record<string, unknown>;
type Element = ReactElement<Props>;

function load(file: string, dependencies: Record<string, unknown>) {
  const exports: Record<string, ComponentType<Props>> = {};
  const code = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  new Function("require", "exports", code)((name: string) => dependencies[name] ?? (name === "react/jsx-runtime" ? require(name) : {}), exports);
  return exports;
}

const whatsapp = load("src/components/WhatsAppLink.tsx", { "../home/footer-content": footerContent });
const workshopModal = load("src/home/WorkshopModal.tsx", {
  "next/image": { default: ({ src, alt }: { src: string; alt: string }) => createElement("img", { src, alt }) },
  "../components/Modal": { default: ({ children, title, eyebrow }: { children: ReactNode; title: string; eyebrow: string }) => createElement("section", { "aria-label": title }, eyebrow, children) },
  "../components/WhatsAppLink": whatsapp,
  "./workshop-details": details,
  "./workshop-modal.module.css": { default: {} },
});

test("cada taller muestra sus aprendizajes y permite consultar la reserva vacacional al WhatsApp institucional", () => {
  for (const workshop of talleres) {
    const html = renderToStaticMarkup(createElement(workshopModal.default, { workshop, onClosed: () => {} }));
    assert.ok(html.includes("Taller de " + workshop.nombre));
    assert.ok(html.includes("/talleres/" + workshop.foto + ".webp"));
    assert.ok(html.includes(details.workshopDetails[workshop.foto].introduction));
    assert.equal((html.match(/<li>/g) ?? []).length, 3);
    assert.match(html, /Ciclo vacacional/);
    assert.match(html, /según disponibilidad/);
    const href = html.match(/href="(https:\/\/wa\.me\/[^"]+)"/)?.[1];
    assert.ok(href);
    const url = new URL(href);
    assert.equal(url.origin + url.pathname, "https://wa.me/51986875500");
    assert.ok(url.searchParams.get("text")?.includes(workshop.nombre));
    assert.ok(url.searchParams.get("text")?.includes("reservar una vacante"));
  }
});

function find(node: unknown, predicate: (element: Element) => boolean): Element | undefined {
  if (Array.isArray(node)) {
    for (const child of node) { const found = find(child, predicate); if (found) return found; }
  } else if (node && typeof node === "object" && "props" in node) {
    const element = node as Element;
    return predicate(element) ? element : find(element.props.children, predicate);
  }
}

test("Me interesa este taller abre el detalle elegido y cerrar permite consultar otro taller", () => {
  const state: unknown[] = [];
  let cursor = 0;
  const modal = () => null;
  const component = load("src/home/Talleres.tsx", {
    react: {
      useContext: () => null,
      useRef: (value: unknown) => ({ current: value }),
      useLayoutEffect: () => {},
      useState: (initial: unknown) => {
        const index = cursor++;
        if (!(index in state)) state[index] = initial;
        return [state[index], (value: unknown) => { state[index] = value; }];
      },
    },
    "./content": { talleres },
    "./WorkshopModal": { default: modal },
    "./talleres.module.css": { default: {} },
  });
  function render() {
    cursor = 0;
    return (component.default as (props: Props) => ReactNode)({});
  }
  for (const workshop of [talleres[0], talleres[9]]) {
    const tree = render();
    assert.equal(find(tree, (element) => element.type === modal), undefined);
    const card = find(tree, (element) => element.type === "article" && element.key === workshop.nombre);
    const button = find(card, (element) => element.type === "button" && element.props["aria-haspopup"] === "dialog");
    assert.ok(button);
    (button.props.onClick as () => void)();
    const dialog = find(render(), (element) => element.type === modal);
    assert.ok(dialog);
    assert.equal(dialog.props.workshop, workshop);
    (dialog.props.onClosed as () => void)();
    assert.equal(find(render(), (element) => element.type === modal), undefined);
  }
});
