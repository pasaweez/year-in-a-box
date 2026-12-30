const $ = (id) => document.getElementById(id), all = (q) => document.querySelectorAll(q), SHORTCUT = "Year in a Box";
const isPhone = /iPhone/.test(navigator.userAgent), calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
let px = isPhone ? [Math.min(screen.width, screen.height), Math.max(screen.width, screen.height)].map((n) => Math.round(n * devicePixelRatio)) : [1179, 2556];
const sample = ["Get a health check", "Read 12 books", "Run 5 km", "Save money every month", "Visit a new city", "Meditate for 7 days", "Study a language for 1 month", "Cook a new dish", "Clean my desk", "Call family every week", "Sleep before midnight for 7 days", "Finish 1 side project", "Hello 2027", "Drink more water for 14 days", "Write a journal for 7 days", "Watch a sunrise", "Go to a museum", "Try a new sport", "Plant a tree", "Give a surprise gift", "No sugary drinks for 1 month", "Learn a new skill", "Take 1 photo a day for 1 month", "Meet an old friend", "Write a year review"];
const THEMES = { "Blue": ["#5578ab", "#e8e6e0", "#a9bad3", "#c44841"], "Grass": ["#1f5c46", "#eef5dc", "#5c8f79", "#c9502c"], "Purple": ["#2a2350", "#f0ecff", "#5d54a0", "#d9346a"], "Lemon": ["#ffd84d", "#2b2a20", "#d3a926", "#ff8a66"], "Sakura": ["#f7c9d4", "#5b1f38", "#e59db0", "#ff8fa6"], "Lavender": ["#cfc8f2", "#2b2450", "#a9a0dc", "#f7f06d"], "Mist": ["#e9eef0", "#1d3138", "#b4c3c8", "#7fd0c0"], "Night": ["#101318", "#f2f4f7", "#444b57", "#2f6bff"] };
const KEYS = ["bg", "ink", "line", "mark"], STYLE = ["color", "mark", "type"], SHEETS = { share: "Share picture", more: "More" }, wide = matchMedia("(min-width:900px)");
const fresh = { quote: "One square at a time", cells: sample.map((text) => ({ text, done: false })), bg: "#5578ab", ink: "#e8e6e0", line: "#a9bad3", mark: "#c44841", font: "Trirong", quoteFont: "Trirong", shape: "circle", size: 100, radius: 0 };
const id = location.pathname.split("/c/")[1];
let card, version, imageKey, runs, view = "phone", model, tool = "home", part = "quoteFont", picked = 0; // tool: home, look (the whole phone), cell, color, mark, type, share

// ---- small helpers
function svg(paths, el = document.createElementNS("http://www.w3.org/2000/svg", "svg")) {
  el.setAttribute("viewBox", "0 0 24 24"); el.setAttribute("class", "i"); el.setAttribute("aria-hidden", "true");
  for (const d of paths) { const p = document.createElementNS(el.namespaceURI, "path"); p.setAttribute("d", d); el.append(p); }
  return el;
}
const button = (cls, onclick, ...kids) => { const b = document.createElement("button"); b.type = "button"; b.className = cls; b.onclick = onclick; b.append(...kids); return b; };
const press = (el, on) => el.setAttribute("aria-pressed", !!on);
const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
let hide;
function say(text, show) { $("status").textContent = text; $("status").classList.toggle("show", !!show); clearTimeout(hide); if (show) hide = setTimeout(() => $("status").classList.remove("show"), 5000); }

// ---- the phone on the stage
// Safari gives the screen size, not the model name. So the default is a model with the same screen, until the user picks one on this device.
function pickModel() {
  const own = isPhone ? px : card.px, list = MODELS.map((_, i) => i), same = own ? list.filter((i) => MODELS[i][1] * MODELS[i][3] === own[0] && MODELS[i][2] * MODELS[i][3] === own[1]) : [];
  const group = (t, l) => { const g = document.createElement("optgroup"); g.label = t; g.append(...l.map((i) => new Option(MODELS[i][0], i))); return g; };
  $("model").replaceChildren(new Option("Full picture", "full"), ...(same.length ? [group(isPhone ? "Same screen as this iPhone" : "Same screen as the card's iPhone", same)] : []), group(same.length ? "Other models" : "iPhone", list.filter((i) => !same.includes(i))));
  const ratio = (i) => Math.abs(MODELS[i][1] / MODELS[i][2] - (own ? own[0] / own[1] : 0)); // Display Zoom gives a size that is not in the list
  let saved = -1; try { saved = MODELS.findIndex((m) => m[0] === localStorage.getItem("model")); } catch {}
  model = saved >= 0 ? saved : same[0] ?? (own ? list.reduce((a, i) => (ratio(i) < ratio(a) ? i : a)) : 1); $("model").value = model;
}
function overlay() {
  const [, w, h, , cut] = MODELS[model], ui = $("ui"), dev = view === "phone", duo = cut === "corner" || cut === "none", top = { island: 59, small: 59, notch: 47, wide: 47, home: 20 }[cut], k = Math.min(w / 393, 1.1);
  $("phone").classList.toggle("device", dev); $("phone").style.borderRadius = dev && cut !== "home" ? `13.5%/${13.5 * w / h}%` : "4px"; ui.hidden = !dev; ui.style.setProperty("--w", w); ui.replaceChildren();
  const put=(cls,x,y,W,H,rad,text="",size=0,bold=400)=>{const e=document.createElement("i"),u=n=>`calc(${n}*var(--p))`;e.className=cls;e.textContent=text; // x is the center
    Object.assign(e.style,{left:u(x-W/2),top:u(y),width:u(W),height:u(H),borderRadius:u(rad),fontSize:size?u(size):"",fontWeight:bold});ui.append(e)};
  if(cut==="island")put("cut",w/2,top-47.5,126,37,19);
  if(cut==="small")put("cut",w/2,top-47.5,82,37,19); // from a leak before the launch, Apple gives no number
  if(cut==="notch")put("cut",w/2,-20,162,53,20);
  if(cut==="wide")put("cut",w/2,-20,210,51,20);
  if(cut==="corner")put("cut",w-42,20,37,37,19);
  if(duo)return;
  put("",w/2,top+22,w,22,0,"Fri 1 Jan",20*k,600);put("",w/2,top+50,w,88*k,0,"9:41",96*k,600);
  put("zone",w/2,top+50+94*k,Math.min(w-48,330*k),58*k,16,"Widgets");
  if(cut!=="home"){put("btn2",75,h-109,58,58,29);put("btn2",w-75,h-109,58,58,29);put("",w/2,h-12,140,5,3);ui.lastChild.style.background="currentColor"}
}
const size = () => (view === "phone" ? [MODELS[model][1] * MODELS[model][3], MODELS[model][2] * MODELS[model][3]] : px);
let looks = [], tab = "color", cam = null, base = 1; // cam: { z: times the normal size, x, y: the point in the middle }
// Motion: a zoom transition. The square that the user taps stays on the screen and grows. One spring without bounce moves all of it, so a new tap
// in the middle of a move turns it smoothly and never starts again from zero. The text and the ring follow the picture in each frame.
const OMEGA = 2 * Math.PI / 0.38; // the spring takes about 0.38 seconds
let at = null, to = null, speed = { s: 0, x: 0, y: 0, rx: 0, ry: 0 }, last = 0, sq = null, mid = 0; // at, to: scale, and place of the picture and of the ring
function camera(still) { // three views: the whole phone, the grid at full width, and one open square
  if (!card || $("edit").hidden) return;
  const W = $("stage").clientWidth, cover = $("sheet").classList.contains("open") && !wide.matches, H = cover ? $("sheet").offsetTop - $("stage").offsetTop - 10 : $("stage").clientHeight;
  const w = 340, [a, b] = size(), h = w * b / a, cells = layout(a, b), k = cells[picked], near = tool === "cell" || (tool !== "look" && !wide.matches);
  let s, x, y;
  if (tool === "cell") { s = Math.min(W * 0.46, 210, (H - 40) * k.w / k.h) / (k.w / a * w); x = (k.x + k.w / 2) / a * w; y = (k.y + k.h / 2) / b * h; }
  else { // cam is what the user did with their fingers. It cannot leave the grid, or the phone
    const [x0, x1, y0, y1] = near ? [0.04 * w, 0.96 * w, 0.37 * h, (cells.at(-1).y + cells[0].h) / b * h + 14] : [-18, w + 18, -16, h + 16];
    base = near ? Math.min(W / (x1 - x0), 1.7) : Math.min(W / (x1 - x0), H / (y1 - y0), 1.35); s = base * (cam?.z ?? 1);
    const keep = (c, lo, hi, room) => (hi - lo <= room + 0.5 ? (lo + hi) / 2 : Math.max(lo + room / 2, Math.min(c, hi - room / 2)));
    x = keep(cam?.x ?? w / 2, x0, x1, W / s); y = keep(cam?.y ?? 0, y0, y1, H / s); if (cam) Object.assign(cam, { x, y });
  }
  const big = cam?.z > 1.02, b2 = $("zoom"), icon = big ? "zoom-out" : "zoom-in";
  b2.classList.toggle("off", tool === "cell" || !(big || wide.matches || tool === "home" || tool === "look")); if (b2.dataset.icon !== icon) { b2.dataset.icon = icon; b2.setAttribute("aria-label", big ? "Zoom out" : "Zoom in"); b2.replaceChildren(svg(UI[icon])); }
  $("edit").classList.toggle("zoom", near); mid = H / 2;
  const kx = k.x / a * w, ky = k.y / b * h, fresh = tool === "cell" && !$("ring").classList.contains("on");
  to = { s, x: W / 2 - x * s, y: H / 2 - y * s, rx: kx, ry: ky };
  if (tool === "cell") { sq = { x: kx, y: ky, s }; write(k.w / a * w * s, k.h / b * h * s, w * s); }
  $("ring").classList.toggle("on", tool === "cell");
  if (!at || still || calm) { at = { ...to }; speed = { s: 0, x: 0, y: 0, rx: 0, ry: 0 }; show(); return; }
  if (fresh) { at.rx = kx; at.ry = ky; speed.rx = speed.ry = 0; } // the ring starts on the square, it does not fly in
  show(); if (!last) { last = performance.now(); $("stage").classList.add("moving"); requestAnimationFrame(move); }
}
function move(now) {
  const dt = Math.min(Math.max(now - last, 0) / 1000, 0.032), e = Math.exp(-OMEGA * dt); last = now; let rest = true;
  for (const n in to) { // the exact answer of a spring with full damping, so a late frame cannot make it shake
    const y = at[n] - to[n], c = speed[n] + OMEGA * y; at[n] = to[n] + (y + c * dt) * e; speed[n] = (speed[n] - OMEGA * c * dt) * e;
    if (Math.abs(at[n] - to[n]) > (n === "s" ? 0.0005 : 0.05) || Math.abs(speed[n]) > (n === "s" ? 0.005 : 0.5)) rest = false;
  }
  if (rest) { at = { ...to }; last = 0; $("stage").classList.remove("moving"); } else requestAnimationFrame(move);
  show();
}
function show() {
  const { s, x, y, rx, ry } = at; $("phone").style.transform = `translate(${x}px,${y}px) scale(${s})`; if (!sq) return;
  $("box").style.transform = `translate(${x + sq.x * s}px,${y + sq.y * s}px) scale(${s / sq.s})`; $("ring").style.transform = `translate(${x + rx * s}px,${y + ry * s}px) scale(${s / sq.s})`;
}
const seen = () => ({ s: at.s, x: ($("stage").clientWidth / 2 - at.x) / at.s, y: (mid - at.y) / at.s }); // where the picture is now, also in the middle of a move
const pen = document.createElement("canvas").getContext("2d");
function write(bw, bh, pw) { // the text field lies exactly on the text of the picture. It is not inside the scaled phone, or iOS zooms the page for small text
  const l = looks[picked], t = $("cellText"); if (!l) return; const f = Math.max(16, l.size * pw), font = `${l.bold ? 700 : 400} ${f}px "${face(card.font)[0]}","Trirong",serif`;
  for (const e of [$("box"), $("ring")]) { e.style.width = bw + "px"; e.style.height = bh + "px"; e.style.borderRadius = card.radius / 100 * Math.min(bw, bh) + "px"; }
  pen.font = font; const m = pen.measureText("H"), dy = l.cap * f - (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2; // CSS centers the line, the picture centers the capitals
  t.style.cssText = `width:${l.room * pw / l.x}px;font:${font};line-height:${l.lh};transform:translateY(${dy}px) scaleX(${l.x});height:0`; t.style.height = t.scrollHeight + "px";
}
// Fingers: two to zoom, one to move. A trackpad works too. A tap on a square still opens it.
const fingers = new Map(); let from, dragged = false, fling = null;
const spot = () => { const r = $("stage").getBoundingClientRect(), p = [...fingers.values()], [a, b = a] = p; return { x: (a[0] + b[0]) / 2 - r.left - r.width / 2, y: (a[1] + b[1]) / 2 - r.top - mid, d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 }; };
const grab = () => { from = fingers.size ? { ...spot(), v: seen() } : null; };
function leaveSquare() { if (tool !== "cell") return; const v = seen(); $("cellText").blur(); setTool("home"); cam = { z: v.s / base, x: v.x, y: v.y }; }
function zoomTo(s, px, py, at) { cam = { z: Math.max(1, Math.min(s / base, 5)) }; const t = base * cam.z; cam.x = px - at.x / t; cam.y = py - at.y / t; }
$("stage").addEventListener("pointerdown", (e) => { if (e.button) return; if (!fingers.size) dragged = false; fingers.set(e.pointerId, [e.clientX, e.clientY]); grab(); });
$("stage").addEventListener("pointermove", (e) => {
  if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); const n = spot();
  if (!dragged) { if (fingers.size < 2 && (Math.hypot(n.x - from.x, n.y - from.y) < 8 || $("box").contains(e.target))) return; dragged = true; leaveSquare(); grab(); }
  const { v } = from; zoomTo(v.s * n.d / from.d, v.x + from.x / v.s, v.y + from.y / v.s, n); const was = at, dt = Math.max(e.timeStamp - (fling?.t ?? 0), 1); camera(true); fling = { t: e.timeStamp, x: (at.x - was.x) / dt * 1000, y: (at.y - was.y) / dt * 1000, one: fingers.size < 2 };
});
for (const t of ["pointerup", "pointercancel"]) addEventListener(t, (e) => { if (!fingers.delete(e.pointerId)) return; grab();
  if (!fingers.size && fling?.one && cam && e.timeStamp - fling.t < 60) { const s = at.s, v = seen(); speed.x = fling.x; speed.y = fling.y; cam.x = v.x - fling.x * 0.12 / s; cam.y = v.y - fling.y * 0.12 / s; camera(); } // the picture keeps the speed of the finger
  if (!fingers.size) fling = null; });
$("stage").addEventListener("click", (e) => { if (dragged && e.detail) { e.preventDefault(); e.stopPropagation(); } }, true); // the end of a drag is not a tap
$("stage").addEventListener("wheel", (e) => {
  if (!e.ctrlKey && !(cam?.z > 1)) return; e.preventDefault(); leaveSquare(); const r = $("stage").getBoundingClientRect(), n = { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - mid }, v = seen();
  if (e.ctrlKey) zoomTo(v.s * Math.exp(-e.deltaY * 0.01), v.x + n.x / v.s, v.y + n.y / v.s, n); else Object.assign(cam, { x: v.x + e.deltaX / v.s, y: v.y + e.deltaY / v.s }); camera(true);
}, { passive: false });
$("zoom").onclick = () => { if (cam?.z > 1.02) cam = null; else { const v = seen(); zoomTo(base * 2, v.x, v.y, { x: 0, y: 0 }); } camera(); };
function place() { const { width: W, height: H } = $("cv"); const boxes = layout(W, H); [...$("hit").children].forEach((e, i) => { e.hidden = i >= boxes.length; }); boxes.forEach((b, i) => { $("hit").children[i].style.cssText = `left:${b.x / W * 100}%;top:${b.y / H * 100}%;width:${b.w / W * 100}%;height:${b.h / H * 100}%`; }); }
$("stage").onscroll = (e) => { e.target.scrollTop = e.target.scrollLeft = 0; }; // a focus must not scroll the picture
let known = "";
async function paint() { // draws at once when fonts and photos are here, so the text of the picture and the text field change in the same frame
  const need = [card.font, card.quoteFont, ...new Set(card.quote + card.cells.map((k) => k.text + (k.photo ? k.photo.slice(-40) : "")).join(""))].join(); if (need !== known) { await assets(); known = need; }
  looks = draw($("cv"), ...size(), null, tool === "cell" ? picked : -1); overlay(); place(); tint(); camera();
  card.cells.forEach((k, i) => { const b = $("hit").children[i]; b.setAttribute("aria-label", k.text || ICONS[k.icon]?.[0] || `Square ${i + 1}`); press(b, k.done); });
  const n = card.cells.slice(0, count()).filter((k) => k.done).length, c = $("count"), s = document.createElement("small"); s.textContent = "/" + count(); c.replaceChildren(String(n), s); c.setAttribute("aria-label", `${n} of ${count()} done`);
}
function tint() { const r = document.documentElement.style; r.setProperty("--bg", card.bg); r.setProperty("--mark", card.mark); r.setProperty("--text", card.ink); r.setProperty("--onmark", light(card.mark) > 0.3 ? "#14161b" : "#fff"); r.setProperty("--clock", light(card.bg) > 0.45 ? "#14161b" : "#fff"); edge(); }
let edgeColor;
function edge() { // Safari colors its bars from the page edge, and keeps the old color until the element there is a new one
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); document.documentElement.style.background = document.body.style.background = "";
  c.fillStyle = getComputedStyle(document.body).backgroundColor; c.fillRect(0, 0, 1, 1); const color = `rgb(${[...c.getImageData(0, 0, 1, 1).data].slice(0, 3).join()})`;
  document.documentElement.style.background = document.body.style.background = color; if (color === edgeColor) return; edgeColor = color;
  const e = $("edge").cloneNode(); e.style.background = color; $("edge").replaceWith(e); document.querySelector("[name=theme-color]").content = color;
}
function stamp(i) { // the mark lands on the square
  if (calm) return; const t0 = performance.now();
  const step = (now) => { const t = Math.min((now - t0) / 260, 1), u = t - 1; draw($("cv"), ...size(), { i, t: card.cells[i].done ? 1 + 2.7 * u ** 3 + 1.7 * u ** 2 : 0 }, tool === "cell" ? picked : -1); if (t < 1 && card.cells[i].done) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// ---- tools
function setTool(t) {
  if (wide.matches && (t === "home" || t === "look")) t = tab; // a wide screen has room for the panel at all times
  if (STYLE.includes(t)) tab = t;
  if ((t === "look") !== (tool === "look")) cam = null; tool = t;
  const panel = wide.matches && t === "cell" ? tab : t, bar = t === "cell" || t === "look" ? t : "home", styled = STYLE.includes(panel), open = styled || panel in SHEETS, hide = (e, on) => { if (e.hidden !== on) e.hidden = on; };
  $("sheet").classList.toggle("open", open); $("sheet").inert = !open; $("dock").inert = open && !wide.matches; hide($("box"), t !== "cell");
  for (const e of all("[data-in]")) hide(e, !e.dataset.in.split(" ").includes(bar) || (e.id === "go" && !isPhone));
  hide($("look"), wide.matches ? bar !== "home" : t !== "look"); hide($("gap"), t !== "look");
  if (open) { // a sheet that closes keeps its content on the way down
    hide($("close"), wide.matches && styled); hide($("tabs"), !styled); hide($("shareName"), styled); if (!styled) $("shareName").textContent = SHEETS[panel];
    for (const s of all("#sheet section")) { const f = s.dataset.for; if (f === panel && s.classList.contains("off")) $("sheet").scrollTop = 0; hide(s, STYLE.includes(f) ? !styled : f !== panel); s.classList.toggle("off", f !== panel); } // the three style tabs share one height, so the sheet does not jump
  }
  fill(); paint(); if (panel === "share") preview();
}
function tileMark(cv, shape, w = 144, h = 152) { cv.width = w; cv.height = h; const c = cv.getContext("2d"); c.fillStyle = card.bg; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2); mark(c, shape, w * 0.86, h * 0.86); c.restore(); }
const markTile = (shape, onclick) => { const b = button("tile", onclick, document.createElement("canvas"), MARKS[shape]); b.dataset.n = shape; return b; };
for (const [n, ic, label] of [["color", "palette", "Style"], ["look", "smartphone", "Preview"], ["share", "share", "Share"], ["more", "ellipsis", "More"]]) { const b = button("", () => setTool(tool === n ? "home" : n), svg(UI[ic]), label); b.dataset.tool = n; $("tools").append(b); }
for (const b of all("[data-tab]")) b.onclick = () => setTool(b.dataset.tab);
const go = (i) => { picked = (i + count()) % count(); setTool("cell"); if (!card.cells[picked].text) $("cellText").focus({ preventScroll: true }); }; // focus here, because iOS opens the keyboard only in a tap
for (const [n, d] of [["prev", -1], ["next", 1]]) { $(n).onmousedown = (e) => e.preventDefault(); $(n).onclick = () => go(picked + d); } // keeps the keyboard open
$("close").onclick = $("back").onclick = () => setTool("home"); addEventListener("keydown", (e) => { if (e.key === "Escape") setTool("home"); });
$("done").onclick = () => { const k = card.cells[picked]; k.done = !k.done; changed(); fill(); stamp(picked); };
for (const b of all("[data-grid]")) b.onclick = () => { card.grid = +b.dataset.grid; picked = Math.min(picked, count() - 1); cam = null; changed(); fill(); if (card.grid < 5) say("Your other goals are safe. Go back to 5 x 5 to see them.", true); };
wide.onchange = () => setTool("home");
for (const e of all("[data-ui]")) svg(UI[e.dataset.ui], e);
for (const n of Object.keys(MARKS)) { $("marks").append(markTile(n, () => { card.shape = n; changed(); fill(); })); }
for (const [n, [bg, ink, line, m]] of Object.entries(THEMES)) { const s = document.createElement("span"), t = document.createElement("b"); t.textContent = "Aa"; s.append(t); s.style.cssText = `background:${bg};color:${ink};--m:${m};border:1px solid ${line}`; const b = button("tile theme", () => { KEYS.forEach((k, i) => { card[k] = THEMES[n][i]; }); changed(); fill(); }, s, n); b.dataset.n = n; $("themes").append(b); }
for (const n of FONTS) { const b = button("font", () => { card[part] = n; changed(); fill(); }, n); b.style.fontFamily = `"${face(n)[0]}"`; b.setAttribute("aria-label", n); b.dataset.n = n; $("fonts").append(b); }
for (const b of all("[data-part]")) b.onclick = () => { part = b.dataset.part; fill(); };
for (let i = 0; i < 25; i++) $("hit").append(button("", () => go(i)));
function fill() {
  if (!card) return; const k = card.cells[picked], put = (el, v) => { if (el.value !== String(v)) el.value = v; };
  put($("quote"), card.quote); for (const e of all("[data-k]")) put(e, card[e.dataset.k]);
  press($("done"), k.done); $("done").firstChild.replaceChildren(); svg(UI[k.done ? "circle-check" : "circle"], $("done").firstChild); put($("cellText"), k.text);
  for (const b of all("[data-tab]")) press(b, b.dataset.tab === tab);
  for (const b of all("[data-grid]")) press(b, +b.dataset.grid === (card.grid ?? 5));
  for (const b of $("marks").children) { press(b, card.shape === b.dataset.n); if (tab === "mark") tileMark(b.firstChild, b.dataset.n); }
  for (const b of all("[data-part]")) press(b, b.dataset.part === part);
  for (const g of all(".seg")) { const l = [...g.children]; g.style.setProperty("--n", l.length); g.style.setProperty("--i", Math.max(0, l.findIndex((b) => b.ariaPressed === "true"))); }
  for (const b of $("themes").children) press(b, THEMES[b.dataset.n].every((v, i) => v === card[KEYS[i]]));
  for (const b of $("fonts").children) press(b, card[part] === b.dataset.n);
}
$("cellText").oninput = (e) => { card.cells[picked].text = e.target.value; changed(); };
$("quote").oninput = (e) => { card.quote = e.target.value; changed(); };
for (const e of all("[data-k]")) e.oninput = () => { card[e.dataset.k] = e.type === "range" ? +e.value : e.value; changed(); fill(); };
$("model").onchange = (e) => { if (e.target.value === "full") view = "full"; else { view = "phone"; model = +e.target.value; try { localStorage.setItem("model", MODELS[model][0]); } catch {} } paint(); };
$("link").onfocus = (e) => e.target.select();
new ResizeObserver(() => camera()).observe($("stage"));
// The keyboard of iOS covers the page, so the editor follows the part that is still visible.
visualViewport?.addEventListener("resize", fitView); visualViewport?.addEventListener("scroll", fitView);
function fitView() { const v = visualViewport, r = document.documentElement.style; if (v.scale > 1.01) return; r.setProperty("--vh", v.height + "px"); r.setProperty("--vt", v.offsetTop + "px"); $("edit").classList.toggle("kb", !wide.matches && v.height < document.documentElement.clientHeight * 0.75); }

// ---- save
async function api(method, path, body) {
  const raw = body instanceof Blob, r = await fetch("/api/cards" + path, { method, headers: body && !raw ? { "content-type": "application/json" } : {}, body: raw ? body : body && JSON.stringify(body) });
  const j = await r.json(); if (!r.ok) throw Object.assign(new Error(j.error), { status: r.status }); return j;
}
let timer, dirty = 0, saving = Promise.resolve();
const queue = (f) => (saving = saving.then(f).catch((e) => { console.error(e); say("Cannot connect. Reload the page.", true); }));
const ready = (on) => { for (const b of [$("go"), $("first")]) b.setAttribute("aria-disabled", !on); };
function changed() { dirty++; ready(false); say("Saving"); paint(); clearTimeout(timer); timer = setTimeout(() => queue(save), 350); }
async function save() {
  const at = dirty;
  try { version = (await api("PUT", "/" + id, { data: card, version })).version; if (at === dirty) { dirty = 0; await push(); } }
  catch (e) {
    if (e.status === 409) { dirty = 0; await load(); await push(); say("Another device changed this card first. You now see the new version. Make your change again.", true); }
    else if (e.status === 401) location.reload();
    else { say("Not saved. Trying again.", true); clearTimeout(timer); timer = setTimeout(() => queue(save), 3000); }
  }
}
async function push() { // each device draws at the size of the last iPhone that opened the card, so the link is always new
  if (!card.px) return say("Saved. Open this card on your iPhone once to set the picture size.");
  await assets(); if (dirty) return;
  const out = document.createElement("canvas"), png = () => new Promise((r) => out.toBlob(r, "image/png"));
  try { // never the preview: it can show another model
    drawHome(out, ...px.map((n) => Math.round(n / 3))); /* it has no detail, so a third of the size is enough */ await api("PUT", `/${id}/image?v=${version}&home=1`, await png());
    draw(out, ...px); await api("PUT", `/${id}/image?v=${version}`, await png());
  } catch (e) { if (e.status === 409) return; throw e; }
  if (dirty) return;
  if (!isPhone) return say("Saved. Tap the shortcut on your iPhone to update.");
  $("go").href = $("first").href = `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT)}&input=text&text=${encodeURIComponent(`${location.origin}/i/${imageKey}.png/?v=${version}`)}`;
  ready(true); say("Ready");
}
async function load() { ({ data: card, version, imageKey, runs } = await api("GET", "/" + id)); card.quoteFont ??= card.font; if (!isPhone && card.px) px = card.px; if (model === undefined) pickModel(); fill(); await paint(); }
document.addEventListener("visibilitychange", () => { if (!document.hidden && card && !dirty) queue(async () => { const v = version; await load(); if (v !== version) await push(); }); });

// ---- is the shortcut on this iPhone? Safari cannot tell. But the shortcut gets the pictures from the server, so the server knows if it ran
let ran = null; // the number of runs before the last tap on Update
const installed = (v) => { try { if (v === undefined) return localStorage.getItem("shortcut") === "1"; localStorage.setItem("shortcut", v ? "1" : "0"); } catch { return false; } };
function setup() { setTool("more"); if (!$("fold1").parentElement.classList.contains("on")) fold(document.querySelector("[aria-controls=fold1]")); }
$("go").onclick = (e) => { if (installed()) ran = runs; else { e.preventDefault(); setup(); say("Add the shortcut to this iPhone first.", true); } };
$("first").onclick = () => { ran = runs; };
document.addEventListener("visibilitychange", async () => {
  if (document.hidden || ran === null) return;
  const before = ran; ran = null;
  for (let i = 0; i < 5; i++) { // the shortcut can still be on its way when the user comes back
    try { runs = (await api("GET", "/" + id)).runs; } catch { return; } // no connection: this says nothing about the shortcut
    if (runs > before) { installed(true); if (tool === "more") setTool("home"); return say("Updated", true); }
    await new Promise((r) => setTimeout(r, 1500)); if (document.hidden || ran !== null) return;
  }
  installed(false); setup(); say("The shortcut did not run. Add it here and try again.", true);
});

// ---- the menu in More: one part is open at a time
function fold(btn) {
  for (const f of all(".fold")) { const b = f.querySelector("button"), on = b === btn && !f.classList.contains("on"); f.classList.toggle("on", on); b.setAttribute("aria-expanded", on); }
}
for (const b of all(".fold h2 button")) b.onclick = () => fold(b);
for (const e of all(".body")) e.ontransitionend = (x) => { if (x.target === e && x.propertyName === "grid-template-rows" && e.parentElement.classList.contains("on")) e.parentElement.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" }); };

// ---- pictures for other screens
const SCREENS = [["Mac or PC, 4K", 3840, 2160], ["Mac or PC, 2560 x 1440", 2560, 1440], ["MacBook", 3024, 1964], ["iPad, upright", 2064, 2752], ["Android phone", 1440, 3120]];
function screens() {
  const own = [Math.round(screen.width * devicePixelRatio), Math.round(screen.height * devicePixelRatio)], list = [...(isPhone ? [["This iPhone", ...px]] : [["This screen", ...own], ...(card.px ? [["Your iPhone", ...card.px]] : [])]), ...SCREENS];
  $("screens").replaceChildren(...list.map(([n, w, h]) => new Option(n, `${w}x${h}`)));
}
let file = null, link, turn = 0;
async function preview() { // makes the file before the tap: Safari opens the share sheet only right after a tap
  if (!$("screens").options.length) screens(); const me = ++turn, [w, h] = $("screens").value.split("x").map(Number), out = document.createElement("canvas"); file = null; acts();
  await assets(); draw(out, w, h); const png = await new Promise((r) => out.toBlob(r, "image/png")); if (me !== turn) return;
  if (!png) return say("Cannot make this picture. Try a smaller size.", true);
  file = new File([png], `year-in-a-box-${w}x${h}.png`, { type: "image/png" }); if (link) URL.revokeObjectURL(link); $("pic").src = link = URL.createObjectURL(file); acts();
}
const canShare = () => !!file && !!navigator.canShare?.({ files: [file] }); // needs https
function acts() { $("sharePic").disabled = $("savePic").disabled = !file; if (!file) return; const ok = canShare(); $("sharePic").hidden = !ok; $("hold").hidden = ok || !isPhone; $("savePic").lastChild.textContent = isPhone ? "Save to Files" : "Download"; }
$("screens").onchange = preview;
$("sharePic").onclick = () => navigator.share({ files: [file] }).catch((e) => { if (e.name !== "AbortError") say("Cannot share. Touch and hold the picture to save it.", true); }); // only the file: a title can hide "Save Image"
$("savePic").onclick = () => { const a = document.createElement("a"), u = URL.createObjectURL(file); a.href = u; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); };

// ---- start
const problem = (e) => ({ wrong_pin: "Wrong PIN.", locked: "Too many wrong tries. Wait 15 minutes and try again.", not_found: "Card not found.", bad_pin: "Use 4 to 6 digits.", too_many_cards: "Too many new cards from your network. Wait one hour and try again.", too_many_tries: "Too many tries from your network. Wait one hour and try again.", full: "The site is full. You cannot make a new card now." })[e.message] ?? "Cannot connect. Try again.";
const form = (name, run) => { $(name).onsubmit = async (e) => { e.preventDefault(); const f = e.target, out = f.querySelector("[role=alert]"), b = f.querySelector("button"); out.textContent = ""; b.disabled = true; try { await run(Object.fromEntries(new FormData(f))); f.reset(); } catch (x) { out.textContent = problem(x); } b.disabled = false; }; };
form("pinForm", async (d) => { await saving; await api("POST", `/${id}/pin`, d); fold(); say("PIN changed.", true); });
form("delForm", async (d) => { await saving; await api("DELETE", "/" + id, d); location.replace("/"); });
async function open() {
  await load(); $("gate").hidden = true; $("edit").hidden = false; $("setup").hidden = !isPhone; $("far").hidden = isPhone; $("link").value = location.href;
  setTool("home"); camera(true);
  if (isPhone && String(card.px) !== String(px)) { card.px = px; changed(); } else await push();
}
function gate() {
  $("gate").hidden = false; const on = [0, 6, 7, 12, 13, 18, 24, 4];
  for (let i = 0; i < 25; i++) { const e = document.createElement("i"), n = on.indexOf(i); if (n >= 0) e.style.cssText = `--on:1;--d:${0.25 + n * 0.12}s`; $("demo").append(e); }
  $("gateTitle").textContent = id ? "Enter the PIN for this card" : "Your goals for the year, on your Lock Screen"; $("gateGo").textContent = id ? "Open card" : "Create card";
  $("gateText").textContent = id ? "You do not need the PIN on this device next time." : "Choose a PIN. You need it to open your card on another device.";
}
$("gateForm").onsubmit = async (e) => {
  e.preventDefault(); $("gateErr").textContent = ""; const pin = $("pin").value;
  try { if (id) { await api("POST", `/${id}/open`, { pin }); await open(); } else location.href = "/c/" + (await api("POST", "", { pin, data: fresh })).id; }
  catch (x) { $("gateErr").textContent = problem(x); }
};
if (id) open().catch((e) => { gate(); if (e.status !== 401) { console.error(e); $("gateErr").textContent = "Cannot open the card. Reload the page."; } }); else gate();
