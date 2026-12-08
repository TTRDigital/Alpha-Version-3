// A "Free Quote" tap made right after the page appears, before its scripts have loaded, must still open the quote form
// (lib/early-quote.ts). The page's scripts are held back 3 s to make the early tap certain. Also checks a normal tap.
//
//   node scripts/check-early-tap.mjs [base-url]          (needs Playwright; not part of npm test)
import { createRequire } from "node:module";

const { chromium, devices } = createRequire(import.meta.url)("playwright");
const base = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "");
const CASES = [
  { name: "desktop header, home", path: "/", ctx: { viewport: { width: 1280, height: 900 } }, button: "header button:has-text(\"Free Quote\")" },
  { name: "desktop header, service page", path: "/thinstone-connecticut/", ctx: { viewport: { width: 1280, height: 900 } }, button: "header button:has-text(\"Free Quote\")" },
  { name: "phone bottom bar, service page", path: "/thinstone-connecticut/", ctx: { ...devices["iPhone 13"] }, button: ".fixed.bottom-3 button:has-text(\"Free Quote\")" },
];

const browser = await chromium.launch();
const failures = [];
for (const c of CASES) {
  for (const early of [true, false]) {
    const ctx = await browser.newContext(c.ctx);
    const page = await ctx.newPage();
    if (early) await page.route(/\/_next\/static\/chunks\/.*\.js/, async (r) => { await new Promise((x) => setTimeout(x, 3000)); await r.continue(); });
    await page.goto(base + c.path, { waitUntil: early ? "domcontentloaded" : "load" });
    if (!early) await page.waitForTimeout(1500);
    const hydratedAtTap = await page.evaluate(() => Boolean(window.__quoteReady));
    await page.locator(c.button).first().click();
    const opened = await page.waitForFunction(() => document.querySelector("dialog")?.open && document.querySelector("dialog form"), null, { timeout: 15000 }).then(() => true, () => false);
    const label = `${c.name}, ${early ? "tap before the scripts load" : "normal tap"}`;
    if (early && hydratedAtTap) failures.push(`${label}: the scripts were already loaded, so the early tap was not tested`);
    if (!opened) failures.push(`${label}: the quote form did not open`);
    console.log(`${opened && !(early && hydratedAtTap) ? "PASS" : "FAIL"} ${label}`);
    await ctx.close();
  }
}
await browser.close();
if (failures.length) { console.log(failures.join("\n")); process.exit(1); }
