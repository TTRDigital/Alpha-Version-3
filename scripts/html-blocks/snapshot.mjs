// The HTML blocks the old WordPress pages had (Sanity "htmlBlock" inside each page's old `content` tree): tables, lists of links and buttons
// (TTR-6111). The built-in copy of those pages (content/legacy/site.data.ts) flattened them into one paragraph; lib/html-block.ts puts the
// real structure back from this snapshot. Read only (the dataset is public).
//   node scripts/html-blocks/snapshot.mjs           -> content/legacy/html-blocks.json
//   node scripts/html-blocks/snapshot.mjs --check   fails if Sanity has a block the snapshot doesn't (so a new one can't go flat unnoticed)
import { readFileSync, writeFileSync } from "node:fs";
const projectId = process.env.NEXT_PUBLIC_ALPHA_SANITY_PROJECT_ID || "7ysj6im9", dataset = process.env.NEXT_PUBLIC_ALPHA_SANITY_DATASET || "production";
const q = `*[!(_id in path("drafts.**")) && defined(path)]{path, content}`;
const r = await fetch(`https://${projectId}.api.sanity.io/v2026-11-01/data/query/${dataset}?query=${encodeURIComponent(q)}`);
if (!r.ok) { console.error(`Sanity answered ${r.status}`); process.exit(1); }
const out = {};
const walk = (v, acc) => { if (Array.isArray(v)) v.forEach((x) => walk(x, acc)); else if (v && typeof v === "object") { if (v._type === "htmlBlock" && typeof v.html === "string" && v.html.trim()) acc.push(v.html); Object.values(v).forEach((x) => walk(x, acc)); } };
for (const d of (await r.json()).result || []) { const acc = []; walk(d.content, acc); if (acc.length) out[d.path] = acc; }
const sorted = Object.fromEntries(Object.keys(out).sort().map((k) => [k, out[k]]));
if (process.argv.includes("--check")) {
  const have = JSON.parse(readFileSync("content/legacy/html-blocks.json", "utf8"));
  const missing = Object.entries(sorted).flatMap(([p, l]) => l.filter((h) => !(have[p] || []).includes(h)).map(() => p));
  if (missing.length) { console.error(`HTML blocks in Sanity missing from the snapshot: ${missing.join(", ")}. Run node scripts/html-blocks/snapshot.mjs`); process.exit(1); }
  console.log("snapshot has every HTML block");
} else {
  writeFileSync("content/legacy/html-blocks.json", JSON.stringify(sorted, null, 1) + "\n");
  console.log(`${Object.keys(sorted).length} pages, ${Object.values(sorted).flat().length} blocks`);
}
