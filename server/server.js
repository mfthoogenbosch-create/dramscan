// Stillwood-backend.
// - Serveert de app (de map erboven) als statische bestanden.
// - GET  /api/health  -> { ok: true }
// - POST /api/scan    -> { text } : herkent een flesetiket met de Claude API.
//
// Starten: ANTHROPIC_API_KEY=... node server.js   (of eerst `ant auth login`)

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const Anthropic = require("@anthropic-ai/sdk").default;
const { scanPrompt } = require("../js/scan-prompt.js");

const PORT = Number(process.env.PORT || 8787);
const ROOT = path.resolve(__dirname, "..");
const MODEL = process.env.STILLWOOD_MODEL || process.env.DRAMSCAN_MODEL || "claude-opus-5-5";
const MAX_BODY = 8 * 1024 * 1024; // 8 MB JSON (foto als base64)
const MAX_CATALOG = 20000; // tekens
const RATE = { windowMs: 60_000, max: Number(process.env.STILLWOOD_SCANS_PER_MIN || process.env.DRAMSCAN_SCANS_PER_MIN || 10) };
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

const client = new Anthropic();

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
};
// Alleen deze mappen en bestanden zijn openbaar; server/, scripts/ en .git niet.
const PUBLIC = [/^\/index\.html$/, /^\/products\.json$/, /^\/distilleries\.json$/, /^\/css\/[\w.-]+$/, /^\/js\/[\w.-]+$/, /^\/sp\/[\w.-]+$/, /^\/icons\/[\w.-]+$/, /^\/manifest\.webmanifest$/];

function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function serveStatic(req, res) {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/") p = "/index.html";
  if (!PUBLIC.some((r) => r.test(p))) return send(res, 404, { error: "Niet gevonden" });
  const file = path.join(ROOT, p);
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, { error: "Niet gevonden" });
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
}

const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < RATE.windowMs);
  list.push(now);
  hits.set(ip, list);
  return list.length > RATE.max;
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error("Foto te groot"), { status: 413 }));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(Object.assign(new Error("Ongeldige JSON"), { status: 400 }));
      }
    });
    req.on("error", reject);
  });
}

async function scan(req, res) {
  const ip = req.socket.remoteAddress || "?";
  if (rateLimited(ip)) return send(res, 429, { error: "Te veel scans, probeer het zo opnieuw" });

  let body;
  try {
    body = await readJson(req);
  } catch (e) {
    return send(res, e.status || 400, { error: e.message });
  }
  const { image, mediaType, catalog } = body || {};
  if (typeof image !== "string" || !image) return send(res, 400, { error: "Geen foto" });
  if (!IMAGE_TYPES.has(mediaType)) return send(res, 400, { error: "Onbekend fototype" });
  const cat = String(catalog || "").slice(0, MAX_CATALOG);

  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: "medium" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: image } },
            { type: "text", text: scanPrompt(cat) },
          ],
        },
      ],
    });
    if (response.stop_reason === "refusal") {
      return send(res, 422, { error: "Deze foto kan niet worden verwerkt" });
    }
    const text = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");
    return send(res, 200, { text });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return send(res, 429, { error: "Herkenning even te druk" });
    if (e instanceof Anthropic.AuthenticationError) {
      console.error("Claude API: geen geldige sleutel");
      return send(res, 503, { error: "Herkenning niet ingesteld" });
    }
    if (e instanceof Anthropic.APIError) {
      console.error("Claude API-fout", e.status, e.message);
      return send(res, 502, { error: "Herkenning mislukt" });
    }
    console.error(e);
    return send(res, 500, { error: "Herkenning mislukt" });
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/api/health" && req.method === "GET") return send(res, 200, { ok: true, model: MODEL });
  if (url.pathname === "/api/scan" && req.method === "POST") return void scan(req, res);
  if (req.method === "GET" || req.method === "HEAD") return serveStatic(req, res);
  return send(res, 405, { error: "Methode niet toegestaan" });
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`Stillwood draait op http://localhost:${PORT}`));
}

module.exports = { server };
