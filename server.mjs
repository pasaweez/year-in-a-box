// Year in a Box: one file server, no dependencies. Run: node server.mjs
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";

const here = import.meta.dirname;
const dataDir = process.env.DATA_DIR ?? `${here}/data`;
mkdirSync(dataDir, { recursive: true });
const db = new DatabaseSync(`${dataDir}/cards.db`, { timeout: 5000 });
db.exec("PRAGMA journal_mode = WAL"); // the backup can read while a card is saved
db.exec("PRAGMA secure_delete = ON"); // a deleted card is also gone from the file
db.exec(`CREATE TABLE IF NOT EXISTS card (id TEXT PRIMARY KEY, pin BLOB, salt BLOB, image_key TEXT UNIQUE,
  data TEXT, version INTEGER DEFAULT 1, fails INTEGER DEFAULT 0, locked_until INTEGER DEFAULT 0, image BLOB);
  CREATE TABLE IF NOT EXISTS session (hash TEXT PRIMARY KEY, card TEXT);`);
if (!db.prepare("SELECT 1 FROM pragma_table_info('card') WHERE name = 'home'").get()) db.exec("ALTER TABLE card ADD COLUMN home BLOB"); // the soft picture for the Home Screen

if (!db.prepare("SELECT 1 FROM pragma_table_info('card') WHERE name = 'runs'").get()) db.exec("ALTER TABLE card ADD COLUMN runs INTEGER DEFAULT 0"); // how many times a shortcut got the pictures

const MAX_FAILS = 5, LOCK_MS = 15 * 60_000;
// Limits for a public site. New cards stop first, so people who have a card can still save it.
const NEW_CARDS = Number(process.env.NEW_CARDS_PER_HOUR ?? 20), MAX_BYTES = Number(process.env.MAX_GB ?? 20) * 1e9;
const used = () => db.prepare("SELECT (page_count - freelist_count) * page_size AS n FROM pragma_page_count, pragma_freelist_count, pragma_page_size").get().n;
const needRoom = (share) => { if (used() >= MAX_BYTES * share) fail(507, "full"); };
const PIN_TRIES = 60; // for each address in one hour. A PIN check takes much CPU, also with the right PIN
const seen = new Map(); // how often each address did a thing in this hour. Only in memory, never on disk
setInterval(() => seen.clear(), 3_600_000).unref();
function limit(req, what, max, error) {
  // Only a proxy that always sets this header may be named here, or anyone can write a false address.
  const ip = (process.env.IP_HEADER && req.headers[process.env.IP_HEADER]) || req.socket.remoteAddress;
  const key = `${what} ${ip.includes(":") && !ip.includes(".") ? network(ip) : ip}`, n = (seen.get(key) ?? 0) + 1;
  if (n > max) fail(429, error);
  seen.set(key, n);
}
function network(ip) { // one home gets a whole /64 of IPv6, so count that as one address
  const [a, b = ""] = ip.split("::"), left = a ? a.split(":") : [], right = b ? b.split(":") : [];
  return [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right].slice(0, 4).map((x) => parseInt(x, 16)).join(":");
}
function clearLog() { // a deleted card also leaves the log file. While the backup reads, try again later
  db.exec("PRAGMA busy_timeout = 0");
  const { busy } = db.prepare("PRAGMA wal_checkpoint(TRUNCATE)").get();
  db.exec("PRAGMA busy_timeout = 5000");
  if (busy) setTimeout(clearLog, 30_000).unref();
}
const token = () => randomBytes(16).toString("base64url");
const sha = (s) => createHash("sha256").update(s).digest("hex");
const hashPin = (pin, salt) => scryptSync(pin, salt, 32);
const fail = (status, error) => { throw Object.assign(new Error(error), { status }); };

const MAX_BODIES = 64_000_000; // all uploads at the same time, so that many large ones cannot use up the memory
let bodies = 0;
async function body(req, max) {
  const parts = []; let n = 0;
  try {
    for await (const c of req.iterator({ destroyOnReturn: false })) { // the answer must still go out
      n += c.length; bodies += c.length;
      if (n > max) fail(413, "too_big");
      if (bodies > MAX_BODIES) fail(503, "busy");
      parts.push(c);
    }
    return Buffer.concat(parts);
  } finally { bodies -= n; }
}
async function json(req) {
  try { return JSON.parse(await body(req, 100_000)) ?? {}; } catch (e) { if (e.status) throw e; fail(400, "bad_json"); }
}
const KEYS = ["quote", "cells", "px", "grid", "bg", "ink", "line", "mark", "font", "quoteFont", "shape", "size", "radius"], CELL = ["text", "done", "icon", "mark", "star", "photo"];
const only = (o, keys) => Object.keys(o).every((k) => keys.includes(k));
function checkPin(pin) { if (typeof pin !== "string" || !/^[0-9]{4,6}$/.test(pin)) fail(400, "bad_pin"); return pin; }
function checkData(d) {
  const ok = d && typeof d === "object" && only(d, KEYS) && typeof d.quote === "string" && d.quote.length <= 80 && Array.isArray(d.cells)
    && (d.px === undefined || (Array.isArray(d.px) && d.px.length === 2 && d.px.every((n) => Number.isInteger(n) && n >= 300 && n <= 4000)))
    && (d.grid === undefined || [3, 4, 5].includes(d.grid)) // a small grid shows the first squares and keeps the others
    && d.cells.length === 25 && d.cells.every((c) => typeof c?.text === "string" && only(c, CELL) && c.text.length <= 60 && typeof c.done === "boolean"
      && (c.icon === undefined || /^[a-z-]{1,30}$/.test(c.icon)) && (c.mark === undefined || /^[a-z]{1,12}$/.test(c.mark)) && (c.star === undefined || typeof c.star === "boolean")
      && (c.photo === undefined || (typeof c.photo === "string" && c.photo.length < 150_000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(c.photo))));
  if (!ok) fail(400, "bad_card");
  return JSON.stringify(d);
}
function usePin(req, id, pin) { // the same five tries for each place that asks for the PIN
  const c = db.prepare("SELECT pin, salt, fails, locked_until FROM card WHERE id = ?").get(id) ?? fail(404, "not_found");
  if (c.locked_until > Date.now()) fail(429, "locked");
  limit(req, "pin", PIN_TRIES, "too_many_tries");
  // No await from here to the update, so two requests cannot share one try.
  if (!timingSafeEqual(hashPin(pin, c.salt), c.pin)) {
    const n = c.fails + 1, lock = n >= MAX_FAILS;
    db.prepare("UPDATE card SET fails = ?, locked_until = ? WHERE id = ?").run(lock ? 0 : n, lock ? Date.now() + LOCK_MS : 0, id);
    fail(lock ? 429 : 403, lock ? "locked" : "wrong_pin");
  }
  db.prepare("UPDATE card SET fails = 0 WHERE id = ?").run(id);
}
function login(req, res, card) {
  const t = token();
  db.prepare("INSERT INTO session VALUES (?, ?)").run(sha(t), card);
  db.prepare("DELETE FROM session WHERE card = ?1 AND rowid NOT IN (SELECT rowid FROM session WHERE card = ?1 ORDER BY rowid DESC LIMIT 20)").run(card); // the last 20 sign-ins stay
  res.setHeader("set-cookie", `s_${card}=${t}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${isHttps(req) ? "; Secure" : ""}`);
}
const isHttps = (req) => req.headers["x-forwarded-proto"] === "https"; // the proxy in front speaks https
function auth(req, id) {
  const t = (req.headers.cookie ?? "").split("; ").find((c) => c.startsWith(`s_${id}=`))?.slice(id.length + 3);
  if (!t || !db.prepare("SELECT 1 FROM session WHERE hash = ? AND card = ?").get(sha(t), id)) fail(401, "pin_needed");
}
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const send = (res, status, value, type = "application/json", more) => {
  // no-transform: Cloudflare must not add its script to the page
  res.writeHead(status, { "content-type": type, "cache-control": "no-store, no-transform", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "content-security-policy": CSP, ...more });
  res.end(type === "application/json" ? JSON.stringify(value) : value);
};
const HTML = "text/html; charset=utf-8", JS = "text/javascript; charset=utf-8";
// Cloudflare can have a rule that keeps each address ending in .js, .css, or .png for a year, and "no-store" does not stop it.
// So the code and the pictures of the cards have addresses with no such ending. Only the fonts, which never change, keep theirs.
const FILES = { "/": ["index.html", HTML], "/privacy": ["privacy.html", HTML], "/icons": ["icons.js", JS], "/draw": ["draw.js", JS], "/app": ["app.js", JS],
  "/fonts/all": ["fonts/fonts.css", "text/css; charset=utf-8"], "/year-in-a-box.shortcut": ["year-in-a-box.shortcut", "application/octet-stream"] };
for (const f of readdirSync(`${here}/web/fonts`)) if (f.endsWith(".woff2")) FILES[`/fonts/${f}`] = [`fonts/${f}`, "font/woff2", { "cache-control": "public, max-age=31536000, immutable" }];

async function handle(req, res) {
  const { pathname: path, searchParams } = URL.parse(req.url, "http://x") ?? fail(400, "bad_url"), m = req.method;
  let r;
  if (m === "GET" && path === "/health") { db.prepare("SELECT 1 FROM card LIMIT 1").get(); return send(res, 200, { ok: true }); }
  if (req.headers["x-forwarded-proto"] === "http") return send(res, 301, {}, "application/json", { location: `https://${req.headers.host}${req.url}` });
  const card = /^\/c\/[\w-]{22}$/.test(path), file = Object.hasOwn(FILES, card ? "/" : path) && FILES[card ? "/" : path];
  if (m === "GET" && file) return send(res, 200, readFileSync(`${here}/web/${file[0]}`), file[1], { ...file[2], ...(card && { "x-robots-tag": "noindex" }) });
  if (m === "GET" && (r = path.match(/^\/i\/([\w-]{22})\.png\/$/))) {
    const row = db.prepare(`SELECT ${searchParams.has("home") ? "coalesce(home, image)" : "image"} AS image FROM card WHERE image_key = ?`).get(r[1]);
    // Only the shortcut asks for the Home Screen picture, so this tells the page that the shortcut works.
    if (row?.image && searchParams.has("home")) db.prepare("UPDATE card SET runs = runs + 1 WHERE image_key = ?").run(r[1]);
    return row?.image ? send(res, 200, Buffer.from(row.image), "image/png") : fail(404, "not_found");
  }
  if (m === "POST" && path === "/api/cards") {
    const b = await json(req), pin = checkPin(b.pin), data = checkData(b.data), id = token(), salt = randomBytes(16);
    needRoom(0.5); limit(req, "new", NEW_CARDS, "too_many_cards");
    db.prepare("INSERT INTO card (id, pin, salt, image_key, data) VALUES (?, ?, ?, ?, ?)").run(id, hashPin(pin, salt), salt, token(), data);
    login(req, res, id);
    return send(res, 201, { id });
  }
  if ((r = path.match(/^\/api\/cards\/([\w-]{22})(\/open|\/image|\/pin)?$/))) {
    const [, id, sub] = r;
    if (m === "POST" && sub === "/open") {
      usePin(req, id, checkPin((await json(req)).pin));
      login(req, res, id);
      return send(res, 200, { id });
    }
    auth(req, id);
    if (m === "POST" && sub === "/pin") { // other devices must use the new PIN
      const b = await json(req), next = checkPin(b.next), salt = randomBytes(16); usePin(req, id, checkPin(b.pin));
      db.prepare("UPDATE card SET pin = ?, salt = ? WHERE id = ?").run(hashPin(next, salt), salt, id);
      db.prepare("DELETE FROM session WHERE card = ?").run(id); login(req, res, id);
      return send(res, 200, {});
    }
    if (m === "DELETE" && !sub) { // the goals, the picture, and the sign-ins. The image link stops too
      usePin(req, id, checkPin((await json(req)).pin));
      db.prepare("DELETE FROM session WHERE card = ?").run(id); db.prepare("DELETE FROM card WHERE id = ?").run(id);
      clearLog();
      return send(res, 200, {});
    }
    if (m === "GET" && !sub) {
      const c = db.prepare("SELECT data, version, image_key, runs FROM card WHERE id = ?").get(id);
      return send(res, 200, { data: JSON.parse(c.data), version: c.version, imageKey: c.image_key, runs: c.runs });
    }
    if (m === "PUT" && !sub) {
      const b = await json(req);
      const done = db.prepare("UPDATE card SET data = ?, version = version + 1 WHERE id = ? AND version = ?").run(checkData(b.data), id, Number(b.version) || 0);
      return done.changes ? send(res, 200, { version: Number(b.version) + 1 }) : fail(409, "newer_version");
    }
    if (m === "PUT" && sub === "/image") {
      const b = await body(req, 2_000_000); needRoom(1);
      if (b.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") fail(400, "not_png");
      // A slow upload from one device must not replace the picture of a newer version.
      const done = db.prepare(`UPDATE card SET ${searchParams.has("home") ? "home" : "image"} = ? WHERE id = ? AND version = ?`).run(b, id, Number(searchParams.get("v")) || 0);
      return done.changes ? send(res, 200, {}) : fail(409, "newer_version");
    }
  }
  fail(404, "not_found");
}

const answer = (req, res) => handle(req, res).catch((e) => {
  if (!e.status) console.error(e);
  // The rest of a refused body is still on its way, so the proxy must not use this connection again.
  if (!req.complete) res.setHeader("connection", "close");
  send(res, e.status ?? 500, { error: e.status ? e.message : "server_error" });
});
for (const host of (process.env.HOST ?? "127.0.0.1").split(",")) createServer({ requestTimeout: 60_000 }, answer).listen(Number(process.env.PORT ?? 4327), host, function () { console.log("listening", this.address()); });
