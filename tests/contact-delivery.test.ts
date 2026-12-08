import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { z } from "zod";
import * as validation from "../src/home/contact-schema.ts";
import * as content from "../src/home/content.ts";
import * as requests from "../src/lib/contact-request.ts";

const inquiry = { nombre: "Ana", correo: "ana@example.com", telefono: "", motivo: "Admisiones", mensaje: "Quisiera información sobre admisiones." };
function loadModule(file: string, dependencies: Record<string, unknown>, globals: Record<string, unknown> = {}) {
  const exports: Record<string, unknown> = {};
  const code = ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function("require", "exports", ...Object.keys(globals), code)((name: string) => {
    assert.ok(name in dependencies, `Unexpected import: ${name}`); return dependencies[name];
  }, exports, ...Object.values(globals));
  return exports;
}

function route(send: (value: validation.ContactInquiry) => Promise<{ sent: boolean; configured: boolean }>) {
  return loadModule("src/app/api/contacto/route.ts", {
    "../../../home/contact-schema": validation, "../../../home/content": content,
    "../../../home/contact-email": { sendContactEmail: send }, "../../../lib/contact-request": requests,
  }).POST as (request: Request) => Promise<Response>;
}
function request(body: unknown = inquiry, origin = "https://cyber.example") {
  return new Request("https://cyber.example/api/contacto", { method: "POST", headers: { origin, "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

test("la ruta valida en servidor, ignora destinatarios del cliente y confirma solo la aceptación SMTP", async () => {
  let received: validation.ContactInquiry | undefined;
  const post = route(async (data) => { received = data; return { sent: true, configured: true }; });
  const result = await post(request({ ...inquiry, nombre: " Ana ", to: "attacker@example.com" }));
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { sent: true });
  assert.equal(received?.nombre, "Ana");
  assert.equal("to" in received!, false);
  const invalid = await post(request({ ...inquiry, correo: "", telefono: "" }));
  assert.equal(invalid.status, 422);
});

test("origen externo, campo trampa y exceso de consultas no provocan envíos", async () => {
  let calls = 0;
  const post = route(async () => { calls++; return { sent: true, configured: true }; });
  assert.equal((await post(request(inquiry, "https://other.example"))).status, 403);
  assert.equal((await post(request({ ...inquiry, website: "spam" }))).status, 400);
  assert.equal(calls, 0);
  for (let i = 0; i < 4; i++) assert.equal((await post(request())).status, 200);
  const limited = await post(request());
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get("Retry-After")) > 0);
  assert.equal(calls, 4);
});

test("la falta de configuración o un error SMTP nunca producen éxito ni exponen detalles internos", async () => {
  const missing = await route(async () => ({ configured: false, sent: false }))(request());
  assert.equal(missing.status, 503);
  const failed = await route(async () => { throw new Error("DO_NOT_LEAK_SMTP_SECRET"); })(request());
  assert.equal(failed.status, 502);
  const response = await failed.text();
  assert.ok(!response.includes("DO_NOT_LEAK"));
  assert.equal(JSON.parse(response).sent, false);
});

test("el cuerpo está limitado aunque falte Content-Length y el límite vuelve a permitir consultas al expirar", async () => {
  await assert.rejects(requests.readContactRequest(request({ mensaje: "x".repeat(17000) })), RangeError);
  const limit = requests.createContactRateLimit();
  for (let i = 0; i < 5; i++) assert.equal(limit("client", 0), 0);
  assert.equal(limit("client", 0), 600);
  assert.equal(limit("client", 600000), 0);
});

test("Google SMTP usa TLS, credenciales privadas y Reply-To solo cuando se proporciona correo", async () => {
  let options: Record<string, unknown> | undefined;
  let message: Record<string, unknown> | undefined;
  const smtp = loadModule("src/home/contact-email.ts", {
    zod: { z }, nodemailer: { default: { createTransport: (value: Record<string, unknown>) => {
      options = value;
      return { sendMail: async (mail: Record<string, unknown>) => { message = mail; return { accepted: ["kevin.pizarro@corporacioncyber.edu.pe"], rejected: [] }; } };
    } } },
  }, { process: { env: { SMTP_USER: "web@corporacioncyber.edu.pe", SMTP_APP_PASSWORD: "aaaa bbbb cccc dddd" } } });
  const send = smtp.sendContactEmail as (data: validation.ContactInquiry) => Promise<{ sent: boolean }>;
  assert.equal((await send(inquiry)).sent, true);
  assert.equal(options?.host, "smtp.gmail.com");
  assert.equal(options?.port, 465);
  assert.equal(options?.secure, true);
  assert.deepEqual(options?.auth, { user: "web@corporacioncyber.edu.pe", pass: "aaaabbbbccccdddd" });
  assert.equal(message?.to, "kevin.pizarro@corporacioncyber.edu.pe");
  assert.equal(message?.replyTo, inquiry.correo);
  assert.match(String(message?.text), /Ana/);
  await send({ ...inquiry, correo: "", telefono: "986875500" });
  assert.equal(message?.replyTo, undefined);
  assert.match(String(message?.text), /986875500/);
});

test("el cliente publica al servidor y exige HTTP correcto y sent=true antes de confirmar", async () => {
  for (const [status, body, expected] of [[200, { sent: true }, true], [503, { sent: false, message: "Temporalmente no disponible" }, false], [200, {}, false]] as const) {
    const client = loadModule("src/home/send-contact-inquiry.ts", {}, { fetch: async (url: string, options: RequestInit) => {
      assert.equal(url, "/api/contacto");
      assert.equal(options.method, "POST");
      assert.deepEqual(JSON.parse(String(options.body)), { ...inquiry, website: "" });
      return Response.json(body, { status });
    } });
    const send = client.sendContactInquiry as validation.SendInquiry;
    assert.equal((await send(inquiry)).sent, expected);
  }
});
