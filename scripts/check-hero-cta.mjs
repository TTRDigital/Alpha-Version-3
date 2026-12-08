// Checks that the banner's call-to-action button is fully visible in the first screen, with clear space
// under it, on every page that opens with the photo/video banner, at phone, tablet, laptop and wide sizes.
//
//   npm run build && npm start            (in one terminal)
//   node scripts/check-hero-cta.mjs [base-url] [--shots dir]
//
// Needs Playwright (`npm i -D playwright` or a global install); it is not part of `npm test`.
// Exits 1 and lists every page and size where the button fails.
import { createRequire } from "node:module";

// require() so a global Playwright install (NODE_PATH) works as well as a local one
const { chromium } = createRequire(import.meta.url)("playwright");

const args = process.argv.slice(2);
const base = (args.find((a) => /^https?:/.test(a)) || "http://localhost:3000").replace(/\/$/, "");
const shotsDir = args.includes("--shots") ? args[args.indexOf("--shots") + 1] : null;
const SIZES = [[375, 667], [390, 844], [768, 1024], [1280, 720], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]];
const SHOT_PAGES = { "/": "home", "/thinstone-connecticut/": "thinstone" };
const CLEAR = 16; // px of clear space required under the button

const xml = await (await fetch(`${base}/sitemap_index.xml`)).text();
const paths = [...xml.matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => m[1]);

const browser = await chromium.launch();
const failures = [];
let checked = 0;
for (const [width, height] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  for (const path of paths) {
    await page.goto(base + path, { waitUntil: "domcontentloaded" });
    const r = await page.evaluate((CLEAR) => {
      const hero = document.querySelector("section[data-hero]");
      const copy = hero?.querySelector(".hero-copy");
      if (!copy) return null; // not the photo/video banner
      const btn = copy.querySelector(".btn, .btn-primary, button");
      if (!btn) return { fail: "no button in the banner" };
      const b = btn.getBoundingClientRect();
      const h = hero.getBoundingClientRect();
      const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      // the phone Call / Free Quote bar fixed at the bottom of small screens
      const bar = [...document.querySelectorAll(".fixed")].find((e) => e.className.includes("bottom-3") && getComputedStyle(e).display !== "none");
      const fold = Math.min(innerHeight, bar ? bar.getBoundingClientRect().top : innerHeight);
      const next = hero.nextElementSibling?.getBoundingClientRect().top;
      const out = [];
      if (b.bottom + CLEAR > fold) out.push(`button bottom ${Math.round(b.bottom)} is not ${CLEAR}px above the fold ${Math.round(fold)}`);
      if (b.bottom + CLEAR > h.bottom) out.push(`button bottom ${Math.round(b.bottom)} has under ${CLEAR}px clear space above the banner's bottom ${Math.round(h.bottom)}`);
      if (copy.getBoundingClientRect().top < header - 1) out.push("banner content runs under the header");
      if (next !== undefined && Math.abs(next - h.bottom) > 0.5) out.push(`gap of ${next - h.bottom}px between the banner and the next section`);
      return { fail: out.join("; ") };
    }, CLEAR);
    if (!r) continue;
    checked++;
    if (r.fail) failures.push(`${width}x${height} ${path}: ${r.fail}`);
    if (shotsDir && SHOT_PAGES[path]) {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.reload({ waitUntil: "load" });
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `${shotsDir}/${SHOT_PAGES[path]}-${width}x${height}.png` });
      await page.emulateMedia({ reducedMotion: "reduce" });
    }
  }
  await ctx.close();
}
await browser.close();
console.log(`Checked ${checked} page views (${checked / SIZES.length} banner pages × ${SIZES.length} sizes)`);
if (failures.length) {
  console.log(`FAIL ${failures.length}:\n${failures.join("\n")}`);
  process.exit(1);
}
console.log("PASS: the banner button is fully visible with clear space under it on every page and size");
