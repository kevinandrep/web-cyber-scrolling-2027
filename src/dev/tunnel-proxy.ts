import { createServer, request, type IncomingHttpHeaders } from "node:http";
import { connect } from "node:net";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const maximumResponseBytes = 64 * 1024 * 1024;

function forwardingHeaders(source: IncomingHttpHeaders) {
  const headers = { ...source };
  const connectionHeaders = String(source.connection ?? "").split(",").map((value) => value.trim().toLowerCase());
  for (const name of ["connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailer", "transfer-encoding", "upgrade", ...connectionHeaders]) {
    delete headers[name];
  }
  return headers;
}

// Local development only: buffer finite HTTP responses so the tunnel receives
// Content-Length instead of a chunked transfer that its gateway may reject.
export function createTunnelProxy(targetPort = 3000) {
  const server = createServer((incoming, outgoing) => {
    const upstream = request({
      hostname: "127.0.0.1", port: targetPort,
      path: incoming.url, method: incoming.method,
      headers: forwardingHeaders(incoming.headers),
      timeout: 60000,
    }, async (response) => {
      try {
        const chunks: Buffer[] = [];
        let bytes = 0;
        for await (const chunk of response) {
          const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          bytes += buffer.length;
          if (bytes > maximumResponseBytes) throw new Error("Response exceeds the development proxy limit");
          chunks.push(buffer);
        }
        const body = Buffer.concat(chunks, bytes);
        const headers = forwardingHeaders(response.headers);
        delete headers["content-length"];
        const status = response.statusCode ?? 502;
        if (status !== 204 && status !== 304) {
          headers["content-length"] = incoming.method === "HEAD" ? response.headers["content-length"] ?? "0" : String(body.length);
        }
        outgoing.writeHead(status, headers);
        outgoing.end(body);
      } catch {
        if (!outgoing.headersSent) outgoing.writeHead(502, { "Content-Type": "text/plain; charset=utf-8" });
        outgoing.end("No se pudo reenviar la respuesta de Next.js.");
      }
    });
    upstream.on("timeout", () => upstream.destroy(new Error("Upstream timeout")));
    upstream.on("error", () => {
      if (outgoing.destroyed || outgoing.writableEnded) return;
      outgoing.writeHead(502, { "Content-Type": "text/plain; charset=utf-8" });
      outgoing.end(`No se pudo conectar con Next.js en 127.0.0.1:${targetPort}.`);
    });
    incoming.on("aborted", () => upstream.destroy());
    outgoing.on("close", () => { if (!outgoing.writableFinished) upstream.destroy(); });
    incoming.pipe(upstream);
  });
  // Preserve local WebSocket upgrades when the tunnelling client supports them.
  server.on("upgrade", (incoming, socket, head) => {
    const upstream = connect(targetPort, "127.0.0.1", () => {
      const lines = [`${incoming.method} ${incoming.url} HTTP/${incoming.httpVersion}`];
      for (let index = 0; index < incoming.rawHeaders.length; index += 2) {
        lines.push(`${incoming.rawHeaders[index]}: ${incoming.rawHeaders[index + 1]}`);
      }
      upstream.write(lines.join("\r\n") + "\r\n\r\n");
      if (head.length) upstream.write(head);
      socket.pipe(upstream).pipe(socket);
    });
    upstream.on("error", () => socket.destroy());
    socket.on("error", () => upstream.destroy());
    socket.on("close", () => upstream.destroy());
    upstream.on("close", () => socket.destroy());
  });
  return server;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const port = Number(process.env.TUNNEL_PROXY_PORT || 3001);
  const target = Number(process.env.TUNNEL_TARGET_PORT || 3000);
  if (![port, target].every((value) => Number.isInteger(value) && value > 0 && value < 65536) || port === target) {
    throw new Error("Los puertos del proxy deben ser válidos y diferentes.");
  }
  const server = createTunnelProxy(target);
  server.on("error", (error) => { console.error(error.message); process.exitCode = 1; });
  server.listen(port, "127.0.0.1", () => {
    console.log(`Proxy local: http://127.0.0.1:${port} -> http://127.0.0.1:${target}`);
    console.log(`En otra terminal: pnpm dlx tunnelmole ${port}`);
  });
}
