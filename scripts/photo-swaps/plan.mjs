// Lists, for each page in pages.mjs, the built-in photos it shows today (TTR-6111): every /images/... photo inside <main>, read from the rendered page
// (so it is exactly what a visitor sees), with the file that renders (a cropped copy when content/legacy/v2-photo-overrides.json crops it).
//   node scripts/photo-swaps/plan.mjs [base URL, default https://alphahardscapes.com]  ->  content/legacy/photo-swaps-plan.json
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { SWAP_PAGES } from "./pages.mjs";

const base = (process.argv[2] || "https://alphahardscapes.com").replace(/\/$/, "");
const overrides = JSON.parse(readFileSync("content/legacy/v2-photo-overrides.json", "utf8"));
const uncrop = new Map(Object.entries(overrides.cropped || {}).map(([from, c]) => [c.src, from]));
const plan = {};
for (const path of SWAP_PAGES) {
  const r = await fetch(base + path, { headers: { "user-agent": "Mozilla/5.0 (TTR photo swaps plan)" } });
  const html = await r.text();
  if (!r.ok || !/<main[\s>]/.test(html)) { console.error(`${path}: ${r.status}, no <main>; skipped`); continue; }
  const main = html.slice(html.search(/<main[\s>]/), html.lastIndexOf("</main>"));
  const files = new Set();
  for (const m of main.matchAll(/(?:src|srcSet|srcset)="([^"]+)"/g)) for (const u of m[1].split(/,\s*/)) {
    const q = /[?&]url=([^&\s]+)/.exec(u.replace(/&amp;/g, "&")); if (!q) continue;
    const file = decodeURIComponent(q[1]); if (file.startsWith("/images/")) files.add(file);
  }
  plan[path] = [...files].filter((f) => existsSync(`public${f}`)).map((file) => ({ from: uncrop.get(file) || file, file })).sort((a, b) => a.from.localeCompare(b.from));
  console.log(`${path}: ${plan[path].length} photos`);
}
writeFileSync("content/legacy/photo-swaps-plan.json", JSON.stringify(plan, null, 1) + "\n");
