// Writes icons.js from an installed lucide-react. Run: node scripts/make_icons.mjs path/to/node_modules/lucide-react
import { readFileSync, writeFileSync } from "node:fs";
const names = "target star heart trophy medal flame sparkles cake gift party-popper car plane map-pin mountain tent bike camera house users phone briefcase file-text laptop code rocket presentation graduation-cap book-open languages pencil podcast calendar-check clock chart-line piggy-bank wallet dumbbell heart-pulse stethoscope footprints glass-water salad moon sun leaf sprout palette music utensils check".split(" ");
const ui = ["circle", "circle-check", "palette", "smartphone", "share", "ellipsis", "zoom-in", "zoom-out", "x", "download", "chevron-down", "chevron-left", "chevron-right"];
const n = Number, ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0`;
const toPath = ([tag, a]) => ({
  path: () => a.d, line: () => `M${a.x1} ${a.y1}L${a.x2} ${a.y2}`, circle: () => ell(n(a.cx), n(a.cy), n(a.r), n(a.r)), ellipse: () => ell(n(a.cx), n(a.cy), n(a.rx), n(a.ry)),
  polyline: () => "M" + a.points, polygon: () => `M${a.points}Z`,
  rect: () => { const x = n(a.x ?? 0), y = n(a.y ?? 0), w = n(a.width), h = n(a.height), r = n(a.rx ?? a.ry ?? 0), c = (dx, dy) => `a${r} ${r} 0 0 1 ${dx} ${dy}`; return `M${x + r} ${y}h${w - 2 * r}${c(r, r)}v${h - 2 * r}${c(-r, r)}h${2 * r - w}${c(-r, -r)}v${2 * r - h}${c(r, -r)}z`; },
})[tag]();
const out = {}, uiOut = {};
for (const [name, label] of [...names.map((x) => [x, x.replaceAll("-", " ")]), ...ui.map((x) => [x])]) {
  const read = (x) => readFileSync(`${process.argv[2]}/dist/esm/icons/${x}.mjs`, "utf8");
  let src = read(name); const alias = src.match(/from '\.\/([a-z0-9-]+)\.mjs'/); // an old name only points to the new file
  if (alias) src = read(alias[1]);
  const m = src.match(/__iconData = (\{[\s\S]*?\n\});/);
  const paths = new Function("return " + m[1])().node.map(toPath);
  if (label) out[name] = [label, paths]; else uiOut[name] = paths;
}
writeFileSync(import.meta.dirname + "/../web/icons.js", `// Lucide icons, ISC license, https://lucide.dev/license. Made by make_icons.mjs: name -> [label, paths on a 24x24 grid]\nconst ICONS=${JSON.stringify(out)};\nconst UI=${JSON.stringify(uiOut)};\n`);
console.log(Object.keys(out).length, "icons");
