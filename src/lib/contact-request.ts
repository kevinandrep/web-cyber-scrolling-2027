const maximumBytes = 16384;

export async function readContactRequest(request: Request): Promise<unknown> {
  if (Number(request.headers.get("content-length")) > maximumBytes) throw new RangeError("Request too large");
  if (!request.body) throw new SyntaxError("Empty request");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maximumBytes) {
        await reader.cancel();
        throw new RangeError("Request too large");
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes));
}

// Best-effort protection per server instance. A distributed deployment should
// also enforce a shared rate limit at its hosting provider or gateway.
export function createContactRateLimit() {
  const windowMs = 10 * 60 * 1000;
  const clients = new Map<string, { count: number; until: number }>();
  let global = { count: 0, until: 0 };
  return (client: string, now = Date.now()) => {
    if (now >= global.until) global = { count: 0, until: now + windowMs };
    for (const [key, entry] of clients) if (now >= entry.until) clients.delete(key);
    const entry = clients.get(client) ?? { count: 0, until: now + windowMs };
    if (global.count >= 60 || entry.count >= 5 || (!clients.has(client) && clients.size >= 1000)) {
      return Math.max(1, Math.ceil(((global.count >= 60 ? global.until : entry.until) - now) / 1000));
    }
    entry.count++;
    global.count++;
    clients.set(client, entry);
    return 0;
  };
}
