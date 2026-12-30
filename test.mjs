// Run: node test.mjs. Starts the server with an empty data folder and checks the parts that can lose or leak a card.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
const DATA_DIR = mkdtempSync(tmpdir() + "/bingo-"), base = "http://127.0.0.1:4399";
const p = spawn(process.execPath, [import.meta.dirname + "/server.mjs"], { env: { ...process.env, DATA_DIR, PORT: "4399", HOST: "127.0.0.1", IP_HEADER: "x-ip", NEW_CARDS_PER_HOUR: "3" } });
await new Promise((r) => p.stdout.once("data", r));
let ip = 0; // each call has its own address, so only the check of the limit meets it
const call = async (method, path, body, cookie = "", more = {}) => {
  const r = await fetch(base + path, { method, redirect: "manual", headers: { cookie, "x-ip": String(ip++), ...more }, body: Buffer.isBuffer(body) ? body : body && JSON.stringify(body) });
  return { status: r.status, cookie: r.headers.get("set-cookie")?.split(";")[0], headers: r.headers, body: r.headers.get("content-type").includes("json") ? await r.json() : Buffer.from(await r.arrayBuffer()) };
};
try {
  const data = { quote: "q", cells: Array.from({ length: 25 }, () => ({ text: "ก", done: false })) };
  for (const pin of ["123", "1234567", "12a4", 1234]) assert.equal((await call("POST", "/api/cards", { pin, data })).status, 400);
  for (const bad of [{ icon: "../x" }, { photo: "https://example.com/a.jpg" }, { photo: "data:image/svg+xml;base64,AAAA" }, { star: 1 }])
    assert.equal((await call("POST", "/api/cards", { pin: "4821", data: { ...data, cells: data.cells.map((c) => ({ ...c, ...bad })) } })).status, 400);
  const a = await call("POST", "/api/cards", { pin: "4821", data }), url = "/api/cards/" + a.body.id;
  const b = await call("POST", "/api/cards", { pin: "4821", data });
  assert.equal((await call("GET", url)).status, 401);
  assert.equal((await call("GET", url, undefined, b.cookie)).status, 401);
  const got = await call("GET", url, undefined, a.cookie);
  assert.equal(got.body.version, 1);
  // Two devices: the second save with the old version must not win.
  const phone = await call("POST", url + "/open", { pin: "4821" });
  const ticked = structuredClone(data); ticked.cells[0].done = true;
  assert.equal((await call("PUT", url, { data: ticked, version: 1 }, phone.cookie)).status, 200);
  assert.equal((await call("PUT", url, { data, version: 1 }, a.cookie)).status, 409);
  assert.equal((await call("GET", url, undefined, a.cookie)).body.data.cells[0].done, true);
  // The image link works with no PIN, but gives only the image.
  const png = Buffer.from("89504e470d0a1a0a00", "hex"), img = `/i/${got.body.imageKey}.png/`;
  assert.equal((await call("GET", img)).status, 404);
  assert.equal((await call("PUT", url + "/image?v=2", png)).status, 401);
  assert.equal((await call("PUT", url + "/image?v=2", Buffer.from("<svg>"), a.cookie)).status, 400);
  assert.equal((await call("PUT", url + "/image?v=1", png, a.cookie)).status, 409);
  assert.equal((await call("PUT", url + "/image?v=2", png, a.cookie)).status, 200);
  assert.deepEqual((await call("GET", img)).body, png);
  // The Home Screen picture has its own place, and the card picture stands in until it is there.
  const soft = Buffer.from("89504e470d0a1a0a01", "hex");
  assert.deepEqual((await call("GET", img + "?v=2&home=1")).body, png);
  assert.equal((await call("PUT", url + "/image?v=1&home=1", soft, a.cookie)).status, 409);
  assert.equal((await call("PUT", url + "/image?v=2&home=1", soft, a.cookie)).status, 200);
  assert.deepEqual((await call("GET", img + "?v=2&home=1")).body, soft);
  assert.deepEqual((await call("GET", img + "?v=2")).body, png);
  // Only the shortcut asks for the Home Screen picture. The page reads this number to see if the shortcut ran.
  assert.equal((await call("GET", url, undefined, a.cookie)).body.runs, 2);
  // Five wrong tries at the same time lock the card, also for the right PIN.
  const tries = await Promise.all(["0001", "0002", "0003", "0004", "0005"].map((pin) => call("POST", url + "/open", { pin })));
  assert.deepEqual(tries.map((t) => t.status).sort(), [403, 403, 403, 403, 429]);
  assert.equal((await call("POST", url + "/open", { pin: "4821" })).status, 429);
  assert.equal((await call("GET", url, undefined, a.cookie)).status, 200);
  // Change the PIN: it needs the old one, and signs out the other devices.
  const c = await call("POST", "/api/cards", { pin: "4821", data: { ...data, grid: 3 } }), cu = "/api/cards/" + c.body.id, other = await call("POST", cu + "/open", { pin: "4821" });
  assert.equal((await call("POST", "/api/cards", { pin: "4821", data: { ...data, grid: 7 } })).status, 400);
  assert.equal((await call("POST", cu + "/pin", { pin: "4821", next: "9999" })).status, 401);
  assert.equal((await call("POST", cu + "/pin", { pin: "0000", next: "9999" }, c.cookie)).status, 403);
  const fresh = await call("POST", cu + "/pin", { pin: "4821", next: "9999" }, c.cookie);
  assert.equal(fresh.status, 200);
  assert.equal((await call("GET", cu, undefined, other.cookie)).status, 401);
  assert.equal((await call("POST", cu + "/open", { pin: "4821" })).status, 403);
  // Delete: only this card, with the PIN, and its picture goes too.
  const key = (await call("GET", cu, undefined, fresh.cookie)).body.imageKey;
  assert.equal((await call("PUT", cu + "/image?v=1", png, fresh.cookie)).status, 200);
  assert.equal((await call("DELETE", cu, { pin: "9999" }, a.cookie)).status, 401);
  assert.equal((await call("DELETE", cu, { pin: "1111" }, fresh.cookie)).status, 403);
  assert.equal((await call("GET", `/i/${key}.png/`)).status, 200);
  assert.equal((await call("DELETE", cu, { pin: "9999" }, fresh.cookie)).status, 200);
  assert.equal((await call("GET", `/i/${key}.png/`)).status, 404);
  assert.equal((await call("POST", cu + "/open", { pin: "9999" })).status, 404);
  assert.equal((await call("GET", url, undefined, a.cookie)).status, 200);
  // Three new cards for each address. One IPv6 home is one address.
  const from = async (ip) => (await call("POST", "/api/cards", { pin: "4821", data }, "", { "x-ip": ip })).status;
  for (const ips of [["203.0.113.9", "203.0.113.9"], ["2001:db8::1", "2001:db8:0:0:ffff::2"]]) assert.deepEqual([await from(ips[0]), await from(ips[1]), await from(ips[0]), await from(ips[1])], [201, 201, 201, 429]);
  assert.equal(await from("203.0.113.10"), 201);
  assert.equal(await from("2001:db8:0:1::1"), 201);
  // The right PIN has a limit too, and a card takes no unknown parts and no large text.
  const opens = await Promise.all(Array.from({ length: 62 }, () => call("POST", `/api/cards/${b.body.id}/open`, { pin: "4821" }, "", { "x-ip": "203.0.113.20" })));
  assert.equal(opens.filter((o) => o.status === 200).length, 60);
  assert.equal(opens.filter((o) => o.status === 429).length, 2);
  assert.equal((await call("GET", "/api/cards/" + b.body.id, undefined, b.cookie)).status, 401); // only the last 20 sign-ins stay
  assert.equal((await call("POST", "/api/cards", { pin: "4821", data: { ...data, junk: "x" } })).status, 400);
  // The server stops reading a large body. The client then sees 413, or a closed connection when it still sends.
  assert.equal(await call("POST", "/api/cards", { pin: "4821", data, junk: "x".repeat(200_000) }).then((r) => r.status, () => 413), 413);
  assert.equal((await call("GET", "//")).status, 400);
  // Behind https the cookie is Secure, and http goes to https.
  const https = await call("GET", "/", undefined, "", { "x-forwarded-proto": "http" });
  assert.equal(https.status, 301);
  assert.match(https.headers.get("location"), /^https:/);
  assert.match((await call("POST", "/api/cards", { pin: "4821", data }, "", { "x-forwarded-proto": "https" })).headers.get("set-cookie"), /; Secure$/);
  assert.doesNotMatch((await call("POST", "/api/cards", { pin: "4821", data })).headers.get("set-cookie"), /Secure/);
  // Every file the page needs comes from this server, and nothing outside web/ does.
  for (const f of ["/", "/privacy", "/app", "/fonts/all", "/fonts/anuphan-400-thai.woff2", "/year-in-a-box.shortcut", "/health"]) assert.equal((await call("GET", f)).status, 200, f);
  for (const f of ["/fonts/..%2f..%2fserver.mjs", "/server.mjs", "/constructor"]) assert.equal((await call("GET", f)).status, 404, f);
  const page = readFileSync(import.meta.dirname + "/web/index.html", "utf8"), app = readFileSync(import.meta.dirname + "/web/app.js", "utf8");
  assert.doesNotMatch(page, /googleapis|gstatic/);
  // Cloudflare may keep an address with a file ending for a year, also a deleted card. See FILES in server.mjs.
  assert.doesNotMatch(page, /(src|href)="[^"]+\.(js|css|png)"/);
  assert.match(app, /\/i\/\$\{imageKey\}\.png\/\?v=/);
  // The backup is a whole database while the server runs.
  execFileSync(process.execPath, [import.meta.dirname + "/scripts/backup.mjs", DATA_DIR + "/copy.db"], { env: { ...process.env, DATA_DIR } });
  const copy = new DatabaseSync(DATA_DIR + "/copy.db", { readOnly: true });
  assert.deepEqual(JSON.parse(copy.prepare("SELECT data FROM card WHERE id = ?").get(a.body.id).data), ticked);
  assert.equal(copy.prepare("SELECT 1 FROM card WHERE id = ?").get(c.body.id), undefined); copy.close();
  console.log("ok");
} finally { p.kill(); rmSync(DATA_DIR, { recursive: true }); }
