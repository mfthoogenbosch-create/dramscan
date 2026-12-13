// Tests zonder Claude API-aanroep: statische bestanden, health en invoercontrole.
const test = require("node:test");
const assert = require("node:assert");
process.env.ANTHROPIC_API_KEY ||= "test-key-niet-gebruikt";
const { server } = require("./server.js");

let base;
test.before(() => new Promise((r) => server.listen(0, () => { base = `http://127.0.0.1:${server.address().port}`; r(); })));
test.after(() => server.close());

test("health", async () => {
  const r = await fetch(base + "/api/health");
  assert.equal(r.status, 200);
  assert.equal((await r.json()).ok, true);
});

test("serveert de app", async () => {
  const r = await fetch(base + "/");
  assert.equal(r.status, 200);
  assert.match(await r.text(), /Stillwood/);
});

test("server-code en git zijn niet openbaar", async () => {
  for (const p of ["/server/server.js", "/.git/config", "/scripts/prod.py", "/../etc/passwd"]) {
    assert.equal((await fetch(base + p)).status, 404, p);
  }
});

test("scan zonder foto geeft 400", async () => {
  const r = await fetch(base + "/api/scan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
  assert.equal(r.status, 400);
});

test("scan met onbekend fototype geeft 400", async () => {
  const r = await fetch(base + "/api/scan", { method: "POST", body: JSON.stringify({ image: "abc", mediaType: "text/html" }) });
  assert.equal(r.status, 400);
});
