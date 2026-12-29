/**
 * What Google Ads and GA4 count: every quote form lands on a thank-you page the site serves (the Tag Manager
 * triggers match those addresses), and the season-end ad page loads the Google Ads tag and fires its conversions.
 *   npm test
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fallbackPages, fallbackSettings } from "../content/site.ts";

const paths = new Set(fallbackPages.map((p) => p.path));

test("every quote form sends the visitor to a thank-you page the site serves", () => {
  assert.ok(fallbackSettings.forms.length > 0);
  for (const f of fallbackSettings.forms) {
    assert.ok(f.redirect, `${f.formKey} has no thank-you page`);
    assert.ok(paths.has(f.redirect), `${f.formKey} goes to ${f.redirect}, which is not a page`);
  }
});

test("the Google Ads landing page's form still goes to /optin-thank-you/", () => {
  assert.equal(fallbackSettings.forms.find((f) => f.formKey === "4233:6989098")?.redirect, "/optin-thank-you/");
});

test("the season-end ad page loads the Google Ads tag and fires form and phone conversions", () => {
  const html = readFileSync(new URL("../public/patios-walkways/index.html", import.meta.url), "utf8");
  assert.match(html, /<script async src="https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=AW-16968251670"><\/script>/);
  assert.match(html, /gtag\('config','AW-16968251670'\)/);
  assert.match(html, /gtag\('event','conversion',\{send_to:'AW-16968251670\/RJK6COyQ89YcEJbyi5s_'\}\)/);
  assert.match(html, /gtag\('event','conversion',\{send_to:'AW-16968251670\/wQkzCO-Q89YcEJbyi5s_'\}\)/);
  assert.doesNotMatch(html, /AW-XXXXXXXXX/);
});
