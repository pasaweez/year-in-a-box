// Makes the pictures and the clip of the README again. Needs ffmpeg and playwright.
// Usage: node docs/showcase/record.mjs <address of the app>
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, devices } from "playwright";

// ---- Fill in this part ----

const SCREEN = "card"; // card.png
const FLOW = "phone"; // phone.gif
const DONE = [1, 3, 5, 9, 12, 16, 18, 24]; // squares that are already finished

/** Makes a card with the sample goals, and opens it. */
async function openCard(page, done = DONE) {
  const id = await page.evaluate(async (done) => {
    const data = structuredClone(fresh);
    for (const n of done) data.cells[n].done = true;
    const r = await fetch("/api/cards", { method: "POST", body: JSON.stringify({ pin: "2027", data }) });
    return (await r.json()).id;
  }, done);
  await page.goto(new URL(`/c/${id}`, URL_OF_APP).href);
  await page.waitForSelector("#edit:not([hidden])");
  await page.evaluate(() => document.fonts.ready);
}

// The story of the clip: goals on the lock screen, one goal done, one tap on Update, and a year that fills up.
// The app draws the lock screen with its own code (draw.js). The taps in the editor are real.
const BAND = 92; // room for the caption, above the app
const YEAR = [[1, "Sat 30 Jan"], [2, "Sat 6 Mar"], [8, "Sun 21 Mar"], [18, "Sat 10 Apr"], [5, "Mon 19 Apr"], [16, "Sat 8 May"], [0, "Fri 28 May"], [10, "Sun 13 Jun"],
  [19, "Wed 30 Jun"], [15, "Sat 17 Jul"], [4, "Sun 8 Aug"], [13, "Fri 27 Aug"], [17, "Sat 18 Sep"], [23, "Sun 3 Oct"], [6, "Fri 22 Oct"], [9, "Sun 7 Nov"], [21, "Sat 27 Nov"], [3, "Sun 12 Dec"], [11, "Thu 23 Dec"], [24, "Fri 31 Dec"]];

/** Adds the caption and a phone with the lock screen on top of the app. */
async function addStory(page) {
  await page.evaluate(async (band) => {
    document.documentElement.style.setProperty("--vt", `${band}px`);
    document.documentElement.style.setProperty("--vh", `${innerHeight - band}px`);
    localStorage.setItem("shortcut", "1"); // as on an iPhone that has the shortcut
    document.addEventListener("click", (e) => { if (e.target.closest("#go")) e.preventDefault(); }); // there is no Shortcuts app here
    setTool("look"); await paint();
    const lock = document.createElement("div"), phone = $("phone").cloneNode(true), text = document.createElement("div");
    phone.querySelector("#hit").remove(); phone.querySelector(".zone")?.remove();
    const k = (innerHeight - band - 24) / (340 * 852 / 393);
    phone.style.transform = `translate(${(innerWidth - 340 * k) / 2}px,${band + 8}px) scale(${k})`;
    lock.style.cssText = "position:fixed;inset:0;z-index:10;background:var(--stage)";
    text.style.cssText = `position:fixed;inset:0 0 auto;height:${band}px;z-index:11;display:grid;place-items:center;text-align:center;padding:8px 20px 0;font:700 25px/1.2 Anuphan,sans-serif;text-wrap:balance`;
    lock.append(phone); document.body.append(lock, text); setTool("home");
    const labels = [...phone.querySelectorAll("#ui i")].filter((e) => e.textContent), look = structuredClone(card);
    window.story = {
      say: (t) => { text.textContent = t; },
      show: (date, time) => { labels[0].textContent = date; labels[1].textContent = time; },
      paint: (pop) => { const own = card; card = look; draw(phone.querySelector("canvas"), 1179, 2556, pop); card = own; },
      tick: (i) => { look.cells[i].done = true; },
      place: (k) => { lock.style.transform = `translateY(${-k * 110}%)`; }, // 0: the lock screen, 1: the app
      wake: (k) => { phone.style.filter = `brightness(${k})`; },
    };
    story.paint();
  }, BAND);
}

/** The steps of the clip. Time passes only in run(), tap(), and drag(). */
async function play({ page, run, tap }) {
  const story = (name, ...args) => page.evaluate(([n, a]) => window.story[n](...a), [name, args]);
  const slide = async (from, to) => { for (let i = 1; i <= 7; i++) { await story("place", from + (to - from) * (1 - (1 - i / 7) ** 3)); await run(FRAME_MS); } };
  const stamp = async (i, frames) => {
    for (let f = 1; f <= frames; f++) { const u = f / frames - 1; await story("paint", { i, t: 1 + 2.7 * u ** 3 + 1.7 * u ** 2 }); await run(FRAME_MS); }
    await story("tick", i);
  };

  await story("say", "Your goals for the year, on your lock screen");
  await story("show", "Fri 1 Jan", "7:30");
  for (const k of [0.15, 0.4, 0.75, 1]) { await story("wake", k); await run(FRAME_MS); }
  await run(1900);

  await story("say", "Cooked a new dish? Tick it off");
  await story("show", "Sun 10 Jan", "19:42");
  await run(700);
  await slide(0, 1);
  await run(250);
  await tap(page.locator("#hit button").nth(7));
  await run(500);
  await tap(page.locator("#done"));
  await run(700);
  await tap(page.locator("#back"));
  await run(500);
  for (let i = 0; i < 100 && (await page.locator("#go").getAttribute("aria-disabled")) !== "false"; i++) await new Promise((r) => setTimeout(r, 50)); // the server saves in real time
  await story("say", "Tap Update");
  await run(400);
  await tap(page.locator("#go"));
  await run(150);

  await slide(1, 0);
  await story("say", "Now you see it each time you pick up your phone");
  await stamp(7, 5);
  await run(1900);

  await story("say", "Goal by goal, the year fills up");
  let minute = 480;
  for (const [i, date] of YEAR) {
    minute = 420 + ((minute * 7 + 131) % 840);
    await story("show", date, `${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, "0")}`);
    await stamp(i, 3);
    await run(FRAME_MS);
  }
  await story("show", "Fri 31 Dec", "22:10");
  await story("say", "31 December: look what you did this year");
  await run(2600);
}

// ---- The recorder, from the readme skill in github.com/pasaweez/skills ----

const URL_OF_APP = process.argv[2];
if (!URL_OF_APP) throw new Error("Give the address of the app, such as http://localhost:4173/");
const HERE = import.meta.dirname;
const FRAME_MS = 50;
const WIDTH = 390;
const HEIGHT = 844;
const made = [];

async function still(browser) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 760 }, deviceScaleFactor: 2 });
  page.setDefaultTimeout(5000);
  await page.goto(URL_OF_APP);
  await page.evaluate(() => document.fonts.ready);
  await openCard(page);
  await page.waitForTimeout(1200);
  const path = join(HERE, `${SCREEN}.png`);
  await page.screenshot({ path });
  made.push(path);
  await page.close();
}

async function clip(browser, frames) {
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, screen: { width: 393, height: 852 }, deviceScaleFactor: 2, colorScheme: "light", userAgent: devices["iPhone 15 Pro"].userAgent });
  page.setDefaultTimeout(5000);
  // The page's clock stands still between pictures, so a slow computer makes the same clip.
  await page.clock.install({ time: new Date("2026-01-01T09:00:00") });
  await page.goto(URL_OF_APP);
  await page.evaluate(() => document.fonts.ready);
  await openCard(page, [12]); // Hello 2027
  await addStory(page);
  await page.clock.pauseAt(new Date("2026-01-01T09:01:00"));
  await page.evaluate(() => {
    const finger = document.createElement("div"); // a recording has no finger
    finger.id = "clip-finger";
    finger.style.cssText = "position:fixed;left:0;top:0;width:36px;height:36px;margin:-18px;border-radius:50%;background:rgba(40,40,40,.35);box-shadow:0 0 0 2px rgba(255,255,255,.8);display:none;pointer-events:none;z-index:2147483647";
    document.body.append(finger);
  });

  let count = 0;
  const run = async (ms) => {
    for (let t = 0; t < ms; t += FRAME_MS) {
      await page.clock.runFor(FRAME_MS);
      // The fake clock does not move CSS and element.animate() animations, so move them by hand.
      await page.evaluate((step) => {
        for (const a of document.getAnimations()) {
          if (a.timeline !== document.timeline) continue; // scroll animations have no time
          a.pause();
          const at = (a.currentTime ?? 0) + step;
          if (at >= a.effect.getComputedTiming().endTime) a.finish();
          else a.currentTime = at;
        }
      }, FRAME_MS);
      await page.screenshot({ path: join(frames, String(count++).padStart(5, "0") + ".png") });
    }
  };

  const finger = async (point) => {
    await page.evaluate((p) => {
      const { style } = document.getElementById("clip-finger");
      style.display = p ? "block" : "none";
      if (p) style.transform = `translate(${p.x}px,${p.y}px)`;
    }, point);
    if (point) await page.mouse.move(point.x, point.y);
  };
  const middle = async (locator) => {
    const box = await locator.first().boundingBox();
    if (!box) throw new Error(`Not on the page: ${locator}`);
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    if (point.x < 0 || point.x > WIDTH || point.y < 0 || point.y > HEIGHT) throw new Error(`Outside the screen, scroll first: ${locator}`);
    return point;
  };

  const tap = async (locator) => {
    await finger(await middle(locator));
    await run(240);
    await page.mouse.down();
    await run(80);
    await page.mouse.up();
    await run(120);
    await finger(null);
  };
  /** Moves like a hand: slow at both ends. */
  const drag = async (locator, dx, dy, ms = 900) => {
    const from = await middle(locator);
    await finger(from);
    await page.mouse.down();
    await run(160);
    const steps = Math.ceil(ms / FRAME_MS);
    for (let i = 1; i <= steps; i++) {
      const t = (1 - Math.cos((Math.PI * i) / steps)) / 2;
      await finger({ x: from.x + dx * t, y: from.y + dy * t });
      await run(FRAME_MS);
    }
    await run(240);
    await page.mouse.up();
    await finger(null);
  };

  await play({ page, run, tap, drag });
  await page.close();
  const path = join(HERE, `${FLOW}.gif`);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(1000 / FRAME_MS), "-i", join(frames, "%05d.png"), "-vf",
    `scale=${WIDTH}:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`, path], { stdio: "inherit" });
  made.push(path);
}

const frames = mkdtempSync(join(tmpdir(), "readme-clip-"));
const browser = await chromium.launch();
try {
  await still(browser);
  await clip(browser, frames);
} finally {
  await browser.close();
  rmSync(frames, { recursive: true });
}
for (const path of made) console.log(path, statSync(path).size);
