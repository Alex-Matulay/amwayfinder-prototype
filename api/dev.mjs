// Run the prototype and the vote backend together on your computer, with nothing to install but Node 18+.
//   node api/dev.mjs            then open http://localhost:8787
// Phones on the same Wi-Fi can open http://<your computer's address>:8787 to vote.
// It runs the real Worker code (worker.mjs) with polls kept in memory, so they're gone when you stop it.

import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import worker, { Poll } from "./worker.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PORT = Number(process.env.PORT) || 8787;
const HOST = process.env.HOST || "0.0.0.0";

// In-memory stand-ins for Durable Object storage and the POLLS namespace.
class MemoryStorage {
  map = new Map();
  async get(k) { return structuredClone(this.map.get(k)); }
  async put(k, v) { this.map.set(k, structuredClone(v)); }
  async list({ prefix = "" } = {}) {
    return new Map([...this.map].filter(([k]) => k.startsWith(prefix)).sort(([a], [b]) => a < b ? -1 : 1).map(([k, v]) => [k, structuredClone(v)]));
  }
  async deleteAll() { this.map.clear(); }
}
const objects = new Map();
const env = {
  ALLOW_ORIGIN: "*",
  POLLS: {
    idFromName: name => name,
    get(id) {
      if (!objects.has(id)) objects.set(id, new Poll({ storage: new MemoryStorage(), setAlarm: async () => {} }));
      const obj = objects.get(id);
      return { fetch: req => obj.fetch(req) };
    },
  },
};

const TYPES = { ".html": "text/html; charset=utf-8", ".md": "text/plain; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".js": "text/javascript", ".css": "text/css" };

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const r = await worker.fetch(new Request(url, { method: req.method, headers: req.headers, body: req.method === "GET" || req.method === "HEAD" ? undefined : body }), env);
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(Buffer.from(await r.arrayBuffer()));
      console.log(req.method, url.pathname, r.status);
      return;
    }
    const rel = normalize(decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname)).replace(/^([/\\])+/, "");
    if (rel.startsWith("..") || rel.startsWith("api") || rel.startsWith(".git")) { res.writeHead(404).end(); return; }
    const data = await readFile(join(ROOT, rel));
    res.writeHead(200, { "content-type": TYPES[extname(rel)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(data);
  } catch {
    if (!res.headersSent) res.writeHead(404, { "content-type": "text/plain" });
    res.end("Not found");
  }
}).listen(PORT, HOST, () => console.log(`AMWAYFINDER prototype with live votes: http://localhost:${PORT}`));
