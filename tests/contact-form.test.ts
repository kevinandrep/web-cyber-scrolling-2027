import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import * as content from "../src/home/content.ts";
import * as validation from "../src/home/contact-schema.ts";
import * as directContact from "../src/home/footer-content.ts";
import * as complex from "../src/home/complejo-content.ts";
import * as contactContent from "../src/home/contact-content.ts";

type Tree = { type: string; props: Record<string, unknown> & { children?: unknown } };
function formHarness(sender?: validation.SendInquiry) {
  const state: unknown[] = [];
  const context = { seleccion: { motivo: "Consulta general" }, elegir() {} };
  const react = {
    createContext: () => context,
    useContext: () => context,
    useRef: (initial: unknown) => ({ current: initial }),
    useState: (initial: unknown) => { const index = state.length; state.push(initial); return [initial, (value: unknown) => { state[index] = value; }]; },
  };
  const jsx = (type: string, props: Tree["props"]): Tree => ({ type, props });
  const moduleRecord = { exports: {} as { Contacto: (props: unknown) => Tree } };
  const requireAdapter = (name: string) => {
    if (name === "react") return react;
    if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
    if (name === "./content") return content;
    if (name === "./contact-schema") return validation;
    if (name === "./footer-content") return directContact;
    if (name === "./complejo-content") return complex;
    if (name === "./contact-content") return contactContent;
    if (name === "./send-contact-inquiry") return { sendContactInquiry: async () => ({ sent: false, message: "El envío está temporalmente fuera de servicio." }) };
    if (name === "../components/Modal") return { default: () => null };
    if (name.endsWith(".css")) return { default: {} };
    throw new Error("Unexpected dependency: " + name);
  };
  class BrowserFormData extends FormData {
    constructor(form: { values: Record<string, string> }) { super(); for (const [key, value] of Object.entries(form.values)) this.set(key, value); }
  }
  const code = ts.transpileModule(readFileSync("src/home/Contacto.tsx", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  new Function("require", "exports", "FormData", code)(requireAdapter, moduleRecord.exports, BrowserFormData);
  const tree = moduleRecord.exports.Contacto({ sendInquiry: sender });
  function find(node: unknown): Tree | null {
    if (!node || typeof node !== "object") return null;
    const element = node as Tree;
    if (element.type === "form") return element;
    for (const child of [element.props?.children].flat()) { const match = find(child); if (match) return match; }
    return null;
  }
  const formNode = find(tree)!;
  let resets = 0;
  let focused = "";
  async function submit(values: Record<string, string>) {
    const form = { values, reset: () => { resets++; }, querySelector: (selector: string) => ({ focus: () => { focused = selector; } }) };
    await (formNode.props.onSubmit as (event: unknown) => Promise<void>)({ preventDefault() {}, currentTarget: form });
  }
  return { state, submit, focused: () => focused, resets: () => resets };
}
const values = { nombre: " Ana ", correo: "ana@example.com", telefono: "", motivo: "Admisiones", mensaje: "Quiero consultar sobre las admisiones." };

test("Enviar conserva los datos y no muestra éxito si el servidor todavía no tiene configuración", async () => {
  const form = formHarness();
  await form.submit(values);
  assert.match(String(form.state[1]), /temporalmente fuera de servicio/);
  assert.equal(form.state[3], false);
  assert.equal(form.resets(), 0);
});

test("un formulario inválido enfoca el primer error y no intenta enviar", async () => {
  let calls = 0;
  const form = formHarness(async () => { calls++; return { sent: true }; });
  await form.submit({ ...values, nombre: " " });
  assert.equal(calls, 0);
  assert.match(form.focused(), /nombre/);
  assert.ok((form.state[0] as validation.ContactErrors).nombre);
  assert.equal(form.state[3], false);
});

test("la confirmación de éxito solo se prepara cuando el futuro servicio confirma la recepción", async () => {
  let received: validation.ContactInquiry | undefined;
  const success = formHarness(async (inquiry) => { received = inquiry; return { sent: true }; });
  await success.submit(values);
  assert.equal(received?.nombre, "Ana");
  assert.equal(success.state[3], true);
  assert.equal(success.resets(), 1);
  const failed = formHarness(async () => ({ sent: false }));
  await failed.submit(values);
  assert.equal(failed.state[3], false);
  assert.equal(failed.resets(), 0);
  assert.match(String(failed.state[1]), /No se pudo enviar/);
});
