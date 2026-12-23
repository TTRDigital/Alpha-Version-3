// The quote forms keep a quick person's message and still stop simple bots, in a real browser (see "Spam guard" in docs/forms/README.md).
// GoHighLevel and TTR OS are stood in for on 127.0.0.1:4010; every other address is blocked, so no real lead is ever sent.
//
//   npm run build && GHL_WEBHOOK_URL=http://127.0.0.1:4010/ghl GHL_SEASON_WEBHOOK_URL=http://127.0.0.1:4010/ghl-season \
//     NEXT_PUBLIC_TTR_SITE_KEY=MOCKKEY NEXT_PUBLIC_TTR_OS_URL=http://127.0.0.1:4010 npx next start &
//   node scripts/check-form-guard.mjs [base-url]          (needs Playwright's full Chromium, for its autofill; not part of npm test)
import http from "node:http";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "");
const caught = [];
const catcher = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => { caught.push(decodeURIComponent(body)); res.end('{"ok":true}'); });
});
await new Promise((ready, fail) => catcher.once("error", fail).listen(4010, "127.0.0.1", ready));
// The ad page with its end coming late, as on a weak signal: everything goes through here, and that page pauses before its last script.
const slow = http.createServer((req, res) => {
  const up = http.request(base + req.url, { method: req.method, headers: { ...req.headers, "accept-encoding": "identity" } }, (r) => {
    if (!/html/.test(r.headers["content-type"] || "")) return void r.pipe(res.writeHead(r.statusCode, r.headers));
    res.writeHead(r.statusCode, { "content-type": r.headers["content-type"] });
    let html = "";
    r.setEncoding("utf8").on("data", (c) => (html += c)).on("end", () => {
      const end = html.lastIndexOf("<script>");
      res.write(html.slice(0, end)); setTimeout(() => res.end(html.slice(end)), 5000);
    });
  });
  req.pipe(up);
});
await new Promise((ready, fail) => slow.once("error", fail).listen(4011, "127.0.0.1", ready));
const SLOW = "http://127.0.0.1:4011";
const browser = await chromium.launch({ channel: "chromium" });

const SEASON = "#lead-form", POPUP = "dialog form", INLINE = "main form[data-ttr-skip]";
const PAGE = { [SEASON]: "/patios-walkways/", [POPUP]: "/thinstone-connecticut/", [INLINE]: "/landing-page/" };
const field = (p, form, kind) => p.locator(`${form} ${{ name: "input[autocomplete=name]", email: "input[type=email]", phone: "input[type=tel]", address: "input[role=combobox]" }[kind]}`);
const press = (p, form) => p.locator(`${form} button[type=submit], ${form} button:not([type])`).first().click();
/** Types into each field, `delay` ms a key (0 = all at once, as a bot does). */
async function type(p, form, delay) {
  for (const [kind, v] of [["name", "Jane Doe"], ["email", p.email], ["phone", "2035550147"], ...(form === SEASON ? [] : [["address", "12 Elm St"]])]) {
    if (delay) await field(p, form, kind).pressSequentially(v, { delay }); else await field(p, form, kind).fill(v);
  }
}
/** The browser's own address autofill, as when a visitor taps the name box and picks their saved details. */
async function autofill(p, form) {
  await field(p, form, "name").click();
  const cdp = await p.context().newCDPSession(p);
  const fields = Object.entries({ NAME_FULL: "Jane Doe", EMAIL_ADDRESS: p.email, PHONE_HOME_WHOLE_NUMBER: "2035550147", ADDRESS_HOME_LINE1: "12 Elm St", ADDRESS_HOME_COUNTRY: "US" }).map(([name, value]) => ({ name, value }));
  await cdp.send("Autofill.enable");
  await cdp.send("Autofill.setAddresses", { addresses: [{ fields }] });
  const { root } = await cdp.send("DOM.getDocument");
  const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: `${form} input[autocomplete=name]` });
  const { node } = await cdp.send("DOM.describeNode", { nodeId });
  await cdp.send("Autofill.trigger", { fieldId: node.backendNodeId, address: { fields } });
  await p.waitForFunction((f) => document.querySelector(`${f} input[type=email]`).value, form);
}
/** A script sets the values without touching the form. */
const setValues = (p) => p.evaluate((email) => { const f = document.getElementById("lead-form"); f.fullName.value = "Jane Doe"; f.email.value = email; f.phone.value = "2035550147"; }, p.email);

/** Opens the landing page with its scripts held back; returns what lets them go. */
async function late(p) {
  let go; const gate = new Promise((r) => (go = r));
  await p.route((u) => u.hostname === new URL(base).hostname, async (r) => { if (r.request().resourceType() === "script") await gate; await r.continue().catch(() => {}); });
  await p.goto(base + PAGE[INLINE], { waitUntil: "commit" }); await field(p, INLINE, "name").waitFor();
  return go;
}

const SENT = "sent", TOLD = "told", QUIET = "quietly dropped";
const CASES = [
  ["ad page: a person types their details", SEASON, SENT, (p) => type(p, SEASON, 80)],
  ["ad page: autofill, then Send at once", SEASON, SENT, (p) => autofill(p, SEASON)],
  ["ad page: back on the page with the details still there, one press", SEASON, SENT, async (p) => {
    await type(p, SEASON, 5); await p.goto(`${base}/about-us/`); await p.goBack({ waitUntil: "load" }); await p.waitForTimeout(3000);
  }],
  ["ad page: four tries with a short phone number, then the right one", SEASON, SENT, async (p) => {
    await type(p, SEASON, 80); await field(p, SEASON, "phone").fill("203555");
    for (let i = 0; i < 4; i++) await Promise.all([p.waitForEvent("dialog", { timeout: 8000 }), press(p, SEASON)]);
    await p.waitForTimeout(200); p.alerts = 0; await field(p, SEASON, "phone").fill("2035550147");
  }],
  ["ad page: back with the details still there, a press that brings only a click (screen reader)", SEASON, SENT, async (p) => {
    await p.addInitScript(() => { for (const n of ["pointerdown", "focusin", "keydown"]) window.addEventListener(n, (e) => { if (window.clickOnly) e.stopImmediatePropagation(); }, true); });
    await type(p, SEASON, 5); await p.goto(`${base}/about-us/`); await p.goBack({ waitUntil: "load" }); await p.waitForTimeout(3000);
    await p.evaluate(() => { window.clickOnly = true; });
  }],
  ["ad page: filled at once (password manager), told, then a second press", SEASON, SENT, async (p) => {
    await type(p, SEASON, 0); await Promise.all([p.waitForEvent("dialog", { timeout: 8000 }), press(p, SEASON)]);
    await p.waitForTimeout(2600); p.alerts = 0;
  }],
  ["pop-up: a person types their details", POPUP, SENT, (p) => type(p, POPUP, 80)],
  ["pop-up: autofill, then Send at once", POPUP, SENT, (p) => autofill(p, POPUP)],
  ["landing page: a person types their details", INLINE, SENT, (p) => type(p, INLINE, 80)],
  ["landing page: typed and sent before the scripts are there", INLINE, SENT, async (p) => {
    const scripts = await late(p); await type(p, INLINE, 60); await press(p, INLINE); await p.waitForTimeout(500); scripts(); return true;
  }],
  ["landing page: typed before the scripts are there, sent after", INLINE, SENT, async (p) => {
    const scripts = await late(p); await type(p, INLINE, 60); scripts(); await p.waitForSelector(`${INLINE}[data-early=ready]`); await p.waitForTimeout(500);
  }],
  ["ad page: typed and sent before the end of the page is there", SEASON, SENT, async (p) => {
    await p.goto(`${SLOW}/patios-walkways/`, { waitUntil: "commit" }); await type(p, SEASON, 60); await press(p, SEASON); return true;
  }],
  ["ad page, bot: fills and sends before the end of the page is there", SEASON, TOLD, async (p) => {
    await p.goto(`${SLOW}/patios-walkways/`, { waitUntil: "commit" }); await p.waitForTimeout(3500); await type(p, SEASON, 0); await press(p, SEASON); return true;
  }],
  ["ad page, bot: fills every field at once", SEASON, TOLD, (p) => type(p, SEASON, 0)],
  ["ad page, bot: fills every field before the page has loaded, sends after", SEASON, TOLD, async (p) => {
    await p.route(/\/images\//, async (r) => { await new Promise((x) => setTimeout(x, 2300)); await r.continue(); });
    await p.goto(`${base}/patios-walkways/`, { waitUntil: "domcontentloaded" }); await p.waitForTimeout(1800);
    await type(p, SEASON, 0); await p.waitForLoadState("load"); await p.waitForFunction(() => performance.now() > 2550);
  }],
  ["ad page, bot: a script fills, then a real press", SEASON, TOLD, setValues],
  ["ad page, bot: a script fills and sends", SEASON, QUIET, async (p) => { await setValues(p); await p.evaluate(() => document.querySelector("#lead-form button").click()); return true; }],
  ["ad page, bot: the hidden field is filled", SEASON, QUIET, async (p) => { await type(p, SEASON, 80); await p.evaluate(() => { document.querySelector("#lead-form [name=website]").value = "x"; }); }],
  ["pop-up, bot: fills every field at once", POPUP, TOLD, (p) => type(p, POPUP, 0)],
];

const failures = [], runId = Math.floor(Math.random() * 250); // each case comes from an address of its own, also when run again
async function run([label, form, expected, fill], n) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, extraHTTPHeaders: { "x-real-ip": `198.18.${runId}.${n + 1}` } });
  await ctx.route((u) => u.hostname !== new URL(base).hostname && u.origin !== SLOW, (r) => r.abort());
  const p = await ctx.newPage();
  p.email = `case${n}x@example.com`; p.alerts = 0;
  p.on("dialog", (d) => { p.alerts++; void d.dismiss(); });
  let seen = "nothing happened";
  try {
    await p.goto(base + PAGE[form], { waitUntil: "load" });
    await p.waitForTimeout(3000);
    if (form === POPUP) { await p.locator('header button:has-text("Free Quote")').first().click(); await p.waitForSelector(POPUP); }
    if (!(await fill(p))) await press(p, form);
    for (let i = 0; i < 100 && seen === "nothing happened"; i++) {
      await p.waitForTimeout(150);
      const thanks = /thank-you/.test(p.url()) || (await p.locator("#form-ok").isVisible());
      const error = p.alerts > 0 || (form !== SEASON && !thanks && (await p.locator(`${form} [role=status]`).textContent({ timeout: 500 }).catch(() => "")));
      const copies = caught.filter((b) => b.includes(p.email)).length;
      if (thanks) seen = copies === 2 ? SENT : copies ? `${copies} copies sent` : QUIET;
      else if (error) seen = copies ? "sent, yet an error shown" : TOLD;
    }
  } catch (e) { seen = String(e).slice(0, 200); }
  if (seen !== expected) failures.push(label);
  console.log(`${seen === expected ? "PASS" : "FAIL"} ${label}: ${seen}${seen === expected ? "" : ` (expected: ${expected})`}`);
  await ctx.close();
}
const queue = CASES.map((c, n) => [c, n]);
await Promise.all([1, 2, 3, 4].map(async () => { while (queue.length) await run(...queue.shift()); }));
await browser.close();
catcher.close(); slow.close();
if (failures.length) process.exit(1);
