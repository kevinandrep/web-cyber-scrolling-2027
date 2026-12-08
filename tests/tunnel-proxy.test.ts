import test from "node:test";
import assert from "node:assert/strict";
import { createServer, request, type Server } from "node:http";
import { once } from "node:events";
import { gzipSync } from "node:zlib";
import { createTunnelProxy } from "../src/dev/tunnel-proxy.ts";

async function listen(server: Server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  return address.port;
}
async function close(server: Server) {
  server.closeAllConnections();
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}
function read(port: number, method = "GET", body = "") {
  return new Promise<{ status: number; headers: Record<string, unknown>; body: Buffer }>((resolve, reject) => {
    const outgoing = request({ hostname: "127.0.0.1", port, method, path: "/", headers: { Host: "public.tunnelmole.net", Origin: "https://public.tunnelmole.net", "Content-Length": Buffer.byteLength(body) } }, (response) => {
      const chunks: Buffer[] = [];
      response.on("data", (chunk) => chunks.push(chunk));
      response.on("end", () => resolve({ status: response.statusCode!, headers: response.headers, body: Buffer.concat(chunks) }));
      response.on("error", reject);
    });
    outgoing.on("error", reject);
    outgoing.end(body);
  });
}

test("el proxy elimina Transfer-Encoding y publica la longitud real sin alterar HTML o contenido comprimido", async () => {
  for (const compressed of [false, true]) {
    const content = Buffer.from("<html>Cyber</html>".repeat(100));
    const encoded = compressed ? gzipSync(content) : content;
    const origin = createServer((incoming, response) => {
      assert.equal(incoming.headers.host, "public.tunnelmole.net");
      assert.equal(incoming.headers.origin, "https://public.tunnelmole.net");
      response.setHeader("Content-Type", "text/html");
      if (compressed) response.setHeader("Content-Encoding", "gzip");
      response.write(encoded.subarray(0, 10));
      response.end(encoded.subarray(10));
    });
    const port = await listen(origin);
    const proxy = createTunnelProxy(port);
    try {
      const result = await read(await listen(proxy));
      assert.equal(result.status, 200);
      assert.equal(result.headers["transfer-encoding"], undefined);
      assert.equal(Number(result.headers["content-length"]), encoded.length);
      assert.deepEqual(result.body, encoded);
      assert.equal(result.headers["content-encoding"], compressed ? "gzip" : undefined);
    } finally { await close(proxy); await close(origin); }
  }
});

test("el proxy conserva el cuerpo POST, los estados y los encabezados de respuesta", async () => {
  const origin = createServer(async (incoming, response) => {
    let body = "";
    for await (const chunk of incoming) body += chunk;
    assert.equal(incoming.method, "POST");
    assert.equal(body, '{"mensaje":"consulta"}');
    response.writeHead(422, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    response.end('{"sent":false}');
  });
  const proxy = createTunnelProxy(await listen(origin));
  try {
    const result = await read(await listen(proxy), "POST", '{"mensaje":"consulta"}');
    assert.equal(result.status, 422);
    assert.equal(result.headers["cache-control"], "no-store");
    assert.equal(result.body.toString(), '{"sent":false}');
  } finally { await close(proxy); await close(origin); }
});
