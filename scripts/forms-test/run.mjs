// End-to-end test of every website form against a local catcher (never Alpha's real GoHighLevel).
//
//   node scripts/forms-test/mock-catcher.mjs /tmp/caught.jsonl &          # stands in for GHL and TTR OS on 127.0.0.1:4010
//   npm run build && GHL_WEBHOOK_URL=http://127.0.0.1:4010/ghl GHL_SEASON_WEBHOOK_URL=http://127.0.0.1:4010/ghl-season \
//     NEXT_PUBLIC_TTR_SITE_KEY=MOCKKEY NEXT_PUBLIC_TTR_OS_URL=http://127.0.0.1:4010 npx next start -p 3100 &
//   node --experimental-strip-types --no-warnings scripts/forms-test/run.mjs /tmp/caught.jsonl docs/forms
//
// Checks per form: HTTP 200 + its thank-you page, exactly one GoHighLevel and one TTR OS request, the contact fields,
// UTM + gclid, the test tag; the spam guards (honeypot, fill time) send nothing; three forms through a real browser.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { legacySite } from "../../content/legacy/site.data.ts";
const { chromium } = createRequire(import.meta.url)("playwright");
const B = "http://localhost:3100", LOG = process.argv[2], OUT = process.argv[3];
const caught = () => readFileSync(LOG, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
const reset = () => writeFileSync(LOG, "");
const results = [];
const value = (f) => /phone/i.test(f.label) ? "(555) 010-0199" : /e-?mail/i.test(f.label || f.id) ? "ttr-test@example.com" : /address/i.test(f.label) ? "1 Test St, Avon, CT 06001" : /zip/i.test(f.label) ? "06001" : /^(full )?name$/i.test(f.label || "") ? "TTR TEST - delete" : f.type === "acceptance" ? "on" : f.type === "select" ? (f.options || [""])[0] : f.type === "textarea" ? "TEST - please delete" : "TEST";
const attribution = { landing_url: "https://alphahardscapes.com/?utm_source=google&utm_medium=cpc&utm_campaign=ttr-test&gclid=TEST-GCLID", referrer: "https://www.google.com/", utm_source: "google", utm_medium: "cpc", utm_campaign: "ttr-test", gclid: "TEST-GCLID" };

// A. Every form through the API, once with the SMS consent box ticked and once unticked (it is optional)
for (const form of legacySite.forms) for (const consent of [true, false]) {
  reset();
  let fields = { phone: "(555) 010-0199", project_address: "1 Test St, Avon, CT 06001", field_e54083e: "$5,000 - $15,000", project_details: "TEST - please delete", sms_consent: "on", ...Object.fromEntries(form.fields.map((f) => [f.id, value(f)])) };
  if (!consent) fields = Object.fromEntries(Object.entries(fields).filter(([k]) => k !== "sms_consent" && !form.fields.some((f) => f.id === k && f.type === "acceptance")));
  const r = await fetch(B + "/api/lead/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ formKey: form.formKey, fields, page: B + "/test-page/", elapsed: 5000, attribution }) });
  const j = await r.json(); await new Promise((x) => setTimeout(x, 300));
  const c = caught(), ghl = c.filter((x) => x.path === "/ghl"), os = c.filter((x) => x.path === "/api/site/form");
  const g = ghl[0] && JSON.parse(ghl[0].body), o = os[0] && Object.fromEntries(new URLSearchParams(os[0].body));
  const checks = { status200: r.status === 200 && j.ok, redirect: j.redirect === form.redirect, oneGhl: ghl.length === 1, oneOs: os.length === 1,
    name: g?.name === "TTR TEST - delete", phone: g?.phone === "+15550100199", email: g?.email === "ttr-test@example.com", gclid: g?.gclid === "TEST-GCLID", utm: g?.utm_source === "google" && g?.utm_campaign === "ttr-test", testTag: g?.tags?.includes("ttr-test"),
    smsConsent: g?.sms_consent === (consent ? "yes" : "no") && o?.f_sms_consent === (consent ? "yes" : "no"),
    osTest: o?.f_test === "1" && /^TEST \|/.test(o?.f_message || ""), osName: o?.f_name === "TTR TEST - delete", osU: /gclid=TEST-GCLID/.test(o?.u || "") };
  results.push({ kind: "api", form: `${form.name} (SMS consent ${consent ? "ticked" : "unticked"})`, key: form.formKey, pass: Object.values(checks).every(Boolean), failed: Object.entries(checks).filter(([, v]) => !v).map(([k]) => k), ghl: g, os: o });
}

// B. Spam guard: honeypot and too-fast fill send nothing; a too-fast sender is told, since it could be a person
for (const [label, extra, status] of [["honeypot", { website: "spam.example", elapsed: 5000 }, 200], ["too fast", { elapsed: 300 }, 400]]) {
  reset(); const form = legacySite.forms[0];
  const r = await fetch(B + "/api/lead/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ formKey: form.formKey, fields: { sms_consent: "on", project_details: "x", ...Object.fromEntries(form.fields.map((f) => [f.id, value(f)])) }, page: B + "/", ...extra }) });
  await new Promise((x) => setTimeout(x, 300));
  results.push({ kind: "spam", form: label, pass: r.status === status && caught().length === 0, failed: caught().length ? ["something was sent"] : r.status !== status ? [`answered ${r.status}`] : [] });
}

// C. Real browser: home inline form, header Free Quote popup, /landing-page/ form (landing first with ad codes)
const browser = await chromium.launch();
async function fillAndSend(page, root, tick = true) {
  const form = page.locator(root).first();
  await form.waitFor();
  for (const el of await form.locator("input:not([name=website]), textarea, select").all()) {
    const type = await el.getAttribute("type"), tag = await el.evaluate((e) => e.tagName), label = (await el.evaluate((e) => e.labels?.[0]?.textContent || e.name)) || "";
    if (type === "checkbox") { if (tick) await el.check(); }
    else if (tag === "SELECT") await el.selectOption({ index: 1 });
    else await el.fill(value({ label: label.replace(/\s*\*$/, ""), id: await el.getAttribute("name"), type: tag === "TEXTAREA" ? "textarea" : type }));
  }
  await page.waitForTimeout(2700);
  await Promise.all([page.waitForURL(/thank-you/, { timeout: 15000 }), form.locator("button[type=submit]").click()]);
}
for (const [name, start, path, open, root, tick = true] of [
  ["Homepage Form (home banner Free Quote popup)", "/?utm_source=google&utm_medium=cpc&utm_campaign=ttr-test&gclid=TEST-GCLID", "/", "section[data-hero] >> text=Free Quote", "[role=dialog] form, dialog form"],
  ["Book a Quote Form (header Free Quote popup)", "/?utm_source=google&gclid=TEST-GCLID", "/thinstone-connecticut/", "header >> text=Free Quote", "dialog form, [role=dialog] form"],
  ["New Form (/landing-page/)", "/landing-page/?utm_source=google&gclid=TEST-GCLID", "/landing-page/", null, "form[data-ttr-skip]"],
  ["Book a Quote Form, SMS consent unticked (header popup)", "/?utm_source=google&gclid=TEST-GCLID", "/contact/", "header >> text=Free Quote", "[role=dialog] form, dialog form", false],
]) {
  reset();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); const page = await ctx.newPage();
  let err = "";
  try {
    await page.goto(B + start, { waitUntil: "load" }); await page.waitForTimeout(1500);
    if (path !== new URL(B + start).pathname) await page.goto(B + path, { waitUntil: "load" });
    if (open) await page.locator(open).first().click();
    await fillAndSend(page, root, tick);
    await page.screenshot({ path: `${OUT}/${name.split(" ")[0].toLowerCase()}${tick ? "" : "-unticked"}-thank-you.png` });
  } catch (e) { err = String(e).slice(0, 200); console.log("status text:", await page.locator("[role=status]").allTextContents().catch(() => "")); }
  await page.waitForTimeout(400);
  const c = caught(), ghl = c.filter((x) => x.path === "/ghl"), os = c.filter((x) => x.path === "/api/site/form");
  const g = ghl[0] && JSON.parse(ghl[0].body);
  results.push({ kind: "browser", form: name, pass: !err && ghl.length === 1 && os.length === 1 && g?.gclid === "TEST-GCLID" && g?.utm_source === "google" && g?.landing_url.includes("gclid=TEST-GCLID") && g?.sms_consent === (tick ? "yes" : "no"), failed: err ? [err] : [`ghl=${ghl.length}`, `os=${os.length}`, `gclid=${g?.gclid}`, `landing=${g?.landing_url}`], thankYou: page.url(), ghl: g });
  await ctx.close();
}
await browser.close();

// D. Season-end ad page form (static page)
reset();
const fd = new URLSearchParams({ fullName: "TTR TEST - delete", email: "ttr-test@example.com", phone: "5550100199", projectAddress: "1 Test St, Avon, CT", source: "TEST", website: "", ttr_ms: "6000" });
const sr = await fetch(B + "/api/season-lead/", { method: "POST", body: fd, headers: { referer: "https://alphahardscapes.com/patios-walkways/?utm_source=google&utm_medium=cpc&gclid=TEST-GCLID" } });
await new Promise((x) => setTimeout(x, 300));
{ const c = caught(); const g = c.find((x) => x.path === "/ghl-season"), o = c.find((x) => x.path === "/api/site/form"); const gb = g && JSON.parse(g.body);
  results.push({ kind: "api", form: "Season-end ad page (/patios-walkways/)", pass: sr.status === 200 && !!g && !!o && gb.gclid === "TEST-GCLID", failed: [], ghl: gb, os: o && Object.fromEntries(new URLSearchParams(o.body)) }); }

writeFileSync(`${OUT}/form-test-results.json`, JSON.stringify(results, null, 1));
for (const r of results) console.log(r.pass ? "PASS" : "FAIL", r.kind.padEnd(7), r.form, r.pass ? "" : JSON.stringify(r.failed));
