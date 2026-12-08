import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ghlPayload, ttrOsPayload, isTestLead } from "../lib/lead-payload.ts";
import { cleanAttribution } from "../lib/attribution.ts";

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
