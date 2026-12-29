// The before and after check for photo swaps (TTR-6111; Ben's rule, Dec 29): before any page's seeded draft can be approved, the page with its swaps
// (the draft, through the site's own preview) must match the page without them (published): the same visible words, the same SEO fields (title,
// description, canonical, robots, H1, every JSON-LD block, Open Graph and Twitter tags), every planned photo swapped, and the same look at 375 and 1440 px
// (screenshots compared pixel by pixel; the photos are the same pictures, only served from Sanity). A page that fails gets its seeded draft taken out
// again (--unset-failing), so its photos stay built in and a photo the client picks there becomes a ticket for the team.
//
//   PREVIEW_SECRET=<the local server's> node scripts/photo-swaps/check.mjs [base, default http://127.0.0.1:3000] [--only /,/masonry/] [--unset-failing]
// Needs: the site running locally in draft-capable mode (VERCEL=1, SANITY_READ_TOKEN, PREVIEW_SECRET) and playwright. Writes photo-swaps-report.{json,md}.
import { createHmac } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const argv = process.argv.slice(2);
const base = (argv.find((a) => /^https?:\/\//.test(a)) || "http://127.0.0.1:3000").replace(/\/$/, "");
const onlyAt = argv.indexOf("--only"), only = onlyAt >= 0 ? argv[onlyAt + 1].split(",") : null;
// --after <base>: a second local server that shows the swaps from a file (PHOTO_SWAPS_FIXTURE), for a check before anything is written to Sanity
const afterAt = argv.indexOf("--after"), afterBase = afterAt >= 0 ? argv[afterAt + 1].replace(/\/$/, "") : null;
const secret = process.env.PREVIEW_SECRET || "";
if (!secret && !afterBase) { console.error("Set PREVIEW_SECRET (the local server's), or give --after <base>."); process.exit(1); }
const plan = JSON.parse(readFileSync("content/legacy/photo-swaps-plan.json", "utf8"));
// --expected <file>: how many swaps each page should show (the fixture's, for a local check); else every planned photo
const expAt = argv.indexOf("--expected"), expected = expAt >= 0 ? JSON.parse(readFileSync(argv[expAt + 1], "utf8")) : plan;
const pages = Object.keys(plan).filter((p) => !only || only.includes(p));
const { chromium } = createRequire(import.meta.url)("playwright");   // the CI job installs it; a global install works too

/** The SEO fields and words a visitor or Google reads, from the page's HTML. */
export function readPage(html) {
  const head = html.slice(0, html.search(/<body[\s>]/) > 0 ? html.search(/<body[\s>]/) : html.length);
  const attr = (re) => [...head.matchAll(re)].map((m) => m[1]).sort();
  const strip = (s) => s.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ").replace(/\s+/g, " ").trim();
  const main = html.includes("<main") ? html.slice(html.search(/<main[\s>]/), html.lastIndexOf("</main>")) : html;
  return {
    title: (/<title>([\s\S]*?)<\/title>/.exec(head) || [])[1] || "",
    description: attr(/<meta name="description" content="([^"]*)"/g),
    canonical: attr(/<link rel="canonical" href="([^"]*)"/g),
    robots: attr(/<meta name="robots" content="([^"]*)"/g),
    og: attr(/<meta property="og:[^"]+" content="([^"]*)"/g),
    twitter: attr(/<meta name="twitter:[^"]+" content="([^"]*)"/g),
    h1: [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => strip(m[1])),
    jsonld: [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).sort(),
    words: strip(main),
    swapped: (html.match(/data-ttr-field="swaps\[_key==&quot;[^&]+&quot;\]\.image"|data-ttr-field="swaps\[_key==\\?"[^"\\]+\\?"\]\.image"/g) || []).length,
  };
}

async function draftCookies(path) {
  const exp = String(Math.floor(Date.now() / 1000) + 3600), sig = createHmac("sha256", secret).update(`${path}\n${exp}`).digest("hex");
  const r = await fetch(`${base}/api/preview?path=${encodeURIComponent(path)}&exp=${exp}&sig=${sig}`, { redirect: "manual" });
  const set = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
  if (r.status !== 307 || !set.length) throw new Error(`the preview didn't open (${r.status})`);
  return set.map((c) => { const [nv] = c.split(";"); const i = nv.indexOf("="); return { name: nv.slice(0, i), value: nv.slice(i + 1), url: base }; });
}

/** Share of pixels that differ clearly between two screenshots of the same size (0 when identical), worked out in the browser. */
async function diffShare(page, a, b) {
  return page.evaluate(async ([x, y]) => {
    const load = (s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
    const [i1, i2] = await Promise.all([load(x), load(y)]);
    if (i1.width !== i2.width || Math.abs(i1.height - i2.height) > 4) return 1;
    const w = i1.width, h = Math.min(i1.height, i2.height), c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"); g.drawImage(i1, 0, 0); const d1 = g.getImageData(0, 0, w, h).data; g.clearRect(0, 0, w, h); g.drawImage(i2, 0, 0); const d2 = g.getImageData(0, 0, w, h).data;
    let n = 0; for (let k = 0; k < d1.length; k += 4) if (Math.abs(d1[k] - d2[k]) + Math.abs(d1[k + 1] - d2[k + 1]) + Math.abs(d1[k + 2] - d2[k + 2]) > 90) n++;
    return n / (w * h);
  }, [a, b]);
}
async function shot(browser, path, width, cookies, at = base) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
  if (cookies) await ctx.addCookies(cookies);
  const p = await ctx.newPage();
  await p.goto(at + path, { waitUntil: "networkidle", timeout: 90_000 });
  // the crew reel and any animation never count: videos hidden, everything scrolled into view so lazy photos load
  await p.addStyleTag({ content: "video{visibility:hidden!important}*{animation:none!important;transition:none!important;caret-color:transparent!important}" });
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } window.scrollTo(0, 0); });
  await p.waitForLoadState("networkidle").catch(() => {});
  await p.waitForTimeout(800);
  const png = await p.screenshot({ fullPage: true });
  await ctx.close();
  return `data:image/png;base64,${png.toString("base64")}`;
}

const browser = await chromium.launch();
const tool = await (await browser.newContext()).newPage();
const results = [];
mkdirSync("photo-swaps-shots", { recursive: true });
for (const path of pages) {
  const why = [];
  try {
    const cookies = afterBase ? null : await draftCookies(path);
    const before = readPage(await (await fetch(base + path)).text());
    const after = readPage(await (await fetch((afterBase || base) + path, { headers: cookies ? { cookie: cookies.map((c) => `${c.name}=${c.value}`).join("; ") } : {} })).text());
    for (const k of ["title", "description", "canonical", "robots", "og", "twitter", "h1", "jsonld"]) if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) why.push(`SEO field ${k} differs`);
    if (before.words !== after.words) why.push("the visible words differ");
    const want = (expected[path] || []).length;
    if (after.swapped < want) why.push(`only ${after.swapped} of ${want} photos are swapped`);
    for (const width of [375, 1440]) {
      const [a, b] = [await shot(browser, path, width, null), await shot(browser, path, width, cookies, afterBase || base)];
      const share = await diffShare(tool, a, b);
      const slug = (path.replace(/\//g, "_") || "_") + `-${width}`;
      writeFileSync(`photo-swaps-shots/${slug}-before.png`, Buffer.from(a.split(",")[1], "base64"));
      writeFileSync(`photo-swaps-shots/${slug}-after.png`, Buffer.from(b.split(",")[1], "base64"));
      if (share > 0.02) why.push(`${width} px: ${(share * 100).toFixed(1)}% of the page looks different`);
      else why.push(`ok ${width} px: ${(share * 100).toFixed(2)}% different`);
    }
  } catch (e) { why.push(`check failed: ${String(e.message || e).slice(0, 200)}`); }
  const pass = why.every((w) => w.startsWith("ok "));
  results.push({ path, pass, photos: (expected[path] || []).length, notes: why });
  console.log(`${pass ? "PASS" : "FAIL"} ${path}: ${why.join("; ")}`);
}
await browser.close();
const failed = results.filter((r) => !r.pass).map((r) => r.path);
writeFileSync("photo-swaps-report.json", JSON.stringify(results, null, 1));
writeFileSync("photo-swaps-report.md", ["| Page | Photos | Result | Notes |", "| --- | --- | --- | --- |",
  ...results.map((r) => `| ${r.path} | ${r.photos} | ${r.pass ? "pass" : "**fail**"} | ${r.notes.join("; ")} |`)].join("\n") + "\n");
if (failed.length && argv.includes("--unset-failing")) execFileSync("node", ["--experimental-strip-types", "--no-warnings", "scripts/photo-swaps/seed.ts", "--unset", failed.join(",")], { stdio: "inherit" });
console.log(`${results.length - failed.length} of ${results.length} pages pass${failed.length ? `; failing: ${failed.join(", ")}` : ""}`);
