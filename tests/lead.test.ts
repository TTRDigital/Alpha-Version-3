import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ghlPayload, ttrOsPayload, isTestLead } from "../lib/lead-payload.ts";
import { cleanAttribution } from "../lib/attribution.ts";
import { quoteFields, SMS_CONSENT, SMS_MARKETING_CONSENT, SMS_MARKETING_ID, smsConsents } from "../lib/forms.ts";
import { fallbackSettings } from "../content/site.ts";

const lead = {
  form: "Pavers Form",
  tag: undefined,
  page: "https://alphahardscapes.com/masonry/",
  fields: { Name: "TTR TEST - delete", Phone: "(555) 010-0199", Email: "test@example.com", "Project Address": "1 Main St, Avon, CT", "Which service are you interested in?": "Pavers", "": "on" },
  attribution: cleanAttribution({ landing_url: "https://alphahardscapes.com/?utm_source=google&gclid=abc", referrer: "https://www.google.com/", utm_source: "google", utm_medium: "cpc", gclid: "abc", evil: "x" }),
};

test("GHL payload maps the contact, service, page and ad codes", () => {
  const p = ghlPayload(lead, new Date("2026-12-08T00:00:00Z"));
  assert.equal(p.name, "TTR TEST - delete");
  assert.equal(p.first_name, "TTR");
  assert.equal(p.phone, "+15550100199");
  assert.equal(p.email, "test@example.com");
  assert.equal(p.address, "1 Main St, Avon, CT");
  assert.equal(p.service_needed, "Pavers");
  assert.equal(p.page_url, "https://alphahardscapes.com/masonry/");
  assert.equal(p.utm_source, "google");
  assert.equal(p.utm_medium, "cpc");
  assert.equal(p.gclid, "abc");
  assert.equal(p.landing_url, "https://alphahardscapes.com/?utm_source=google&gclid=abc");
  assert.ok(p.test);
  assert.deepEqual(p.tags, ["website-lead", "ttr-test"]);
});

test("TTR OS copy is marked TEST and carries the landing address", () => {
  const q = ttrOsPayload(lead, "KEY");
  assert.equal(q.get("k"), "KEY");
  assert.equal(q.get("p"), "/masonry/");
  assert.equal(q.get("u"), "https://alphahardscapes.com/?utm_source=google&gclid=abc");
  assert.equal(q.get("f_name"), "TTR TEST - delete");
  assert.equal(q.get("f_test"), "1");
  assert.match(q.get("f_message") || "", /^TEST \| Pavers Form \| Which service are you interested in\?: Pavers/);
});

test("a real lead is not tagged as a test", () => {
  assert.equal(isTestLead("Jane Smith"), false);
  const p = ghlPayload({ ...lead, fields: { ...lead.fields, Name: "Jane Smith" } });
  assert.deepEqual(p.tags, ["website-lead"]);
  assert.equal(ttrOsPayload({ ...lead, fields: { ...lead.fields, Name: "Jane Smith" } }, "K").get("f_test"), null);
});

test("unknown attribution keys are dropped", () => {
  assert.equal((lead.attribution as Record<string, string>).evil, undefined);
});

test("no GoHighLevel webhook address is kept in the code", () => {
  for (const f of ["lib/lead.ts", "lib/lead-payload.ts", "app/api/lead/route.ts", "app/api/season-lead/route.ts"]) {
    assert.doesNotMatch(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"), /hooks\/[A-Za-z0-9]+\/webhook-trigger/, f);
  }
});

test("SMS consent: ticked sends yes, unticked sends no (GHL and TTR OS)", () => {
  const yes = { ...lead, smsConsent: true }, no = { ...lead, smsConsent: false };
  assert.equal(ghlPayload(yes).sms_consent, "yes");
  assert.equal(ghlPayload(no).sms_consent, "no");
  assert.equal(ghlPayload({ ...lead }).sms_consent, "no", "no answer counts as no");
  assert.equal(ttrOsPayload(yes, "K").get("f_sms_consent"), "yes");
  assert.equal(ttrOsPayload(no, "K").get("f_sms_consent"), "no");
});

test("each texting box answers only for itself, on every form, all the way to GHL and TTR OS", () => {
  for (const form of fallbackSettings.forms.map(quoteFields)) {
    const own = form.fields.find((f) => f.type === "acceptance" && f.id !== SMS_MARKETING_ID)!.id;
    for (const texts of ["on", ""]) for (const marketing of ["on", ""]) {
      const got = { ...lead, ...smsConsents(form, { [own]: texts, [SMS_MARKETING_ID]: marketing }) };
      const want = [texts ? "yes" : "no", marketing ? "yes" : "no"];
      assert.deepEqual([ghlPayload(got).sms_consent, ghlPayload(got).sms_marketing_consent], want, form.name);
      const os = ttrOsPayload(got, "K");
      assert.deepEqual([os.get("f_sms_consent"), os.get("f_sms_marketing_consent")], want, form.name);
    }
    assert.deepEqual(smsConsents(form, {}), { smsConsent: false, smsMarketingConsent: false });
  }
  // A consent field in Sanity with no ID, or with the marketing box's ID, must not mix the two answers up
  for (const id of ["", SMS_MARKETING_ID]) {
    const form = quoteFields({ ...fallbackSettings.forms[0], fields: [{ id, type: "acceptance", label: "", text: "Old words" }] });
    assert.deepEqual(form.fields.filter((f) => f.type === "acceptance").map((f) => f.id), ["sms_consent", SMS_MARKETING_ID]);
    assert.deepEqual(smsConsents(form, { sms_consent: "on" }), { smsConsent: true, smsMarketingConsent: false });
  }
  assert.doesNotMatch(SMS_CONSENT, /offers|marketing text/, "the box about a project does not ask for offers");
});

test("every quote form has the two texting boxes, optional and with the same wording", () => {
  for (const form of fallbackSettings.forms.map(quoteFields)) {
    const consent = form.fields.filter((f) => f.type === "acceptance");
    assert.deepEqual(consent.map((f) => f.text), [SMS_CONSENT, SMS_MARKETING_CONSENT], form.name);
    for (const f of consent) assert.equal(f.required, false, `${form.name}: consent must be optional`);
    for (const re of [/name/i, /phone/i, /e-?mail/i, /address/i]) assert.ok(form.fields.find((f) => re.test(f.label))?.required, `${form.name}: ${re} stays required`);
  }
});
