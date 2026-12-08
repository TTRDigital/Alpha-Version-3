import test from "node:test";
import assert from "node:assert/strict";
import { businessJsonLd, visibleFaqs } from "../lib/seo.ts";
import { fallbackPages, fallbackSettings } from "../content/site.ts";

test("business schema: town and ZIP only, no hours, no email, no ratings", () => {
  const ld = businessJsonLd(fallbackSettings) as Record<string, unknown>;
  assert.equal(ld.name, "Alpha Hardscapes");
  assert.equal(ld.telephone, "+14752276896");
  const addr = ld.address as Record<string, string>;
  assert.equal(addr.addressLocality, "New Haven");
  assert.equal(addr.postalCode, "06510");
  assert.equal(addr.streetAddress, undefined, "never a street address");
  assert.equal(ld.openingHoursSpecification, undefined, "hours are not shown on the site");
  const geo = ld.geo as Record<string, number>;
  assert.deepEqual([geo.latitude, geo.longitude], [41.3083, -72.9279], "geo is the New Haven town centre, as on the live site");
  assert.equal(ld.email, undefined, "the email is not shown on the site");
  const json = JSON.stringify(ld);
  assert.doesNotMatch(json, /aggregateRating|"Review"|ratingValue/i);
});

test("FAQ schema only from questions that are on the page", () => {
  const masonry = fallbackPages.find((p) => p.path === "/masonry/")!;
  const faqs = visibleFaqs(masonry);
  assert.ok(faqs.length > 0);
  const text = JSON.stringify(masonry.sections);
  for (const f of faqs) assert.ok(text.includes(JSON.stringify(f.q).slice(1, -1)), f.q);
});

test("author archives: grok, kia and ttrdigital retired to /blog/; ryan and sebastian noindex", async () => {
  const { fallbackPages, retiredPages } = await import("../content/site.ts");
  const { redirects } = await import("../redirects.ts");
  for (const a of ["grok", "kia", "ttrdigital"]) {
    const path = `/author/${a}/`;
    assert.ok(retiredPages.includes(path), path);
    assert.ok(!fallbackPages.some((p) => p.path === path), `${path} still served`);
    assert.equal(redirects.find((r) => r.source === path && !r.has)?.destination, "/blog/", path);
    assert.equal(redirects.find((r) => r.source === `/author/${a}/page/:n/`)?.destination, "/blog/", `${path} later pages`);
  }
  for (const a of ["ryan", "sebastian"]) {
    const p = fallbackPages.find((x) => x.path === `/author/${a}/`);
    assert.ok(p, a);
    assert.match(p!.seo.robots || "", /noindex/, `${a} must be noindex`);
  }
});

test("no pool service in the business schema (Alpha does not do pools)", () => {
  const ld = businessJsonLd(fallbackSettings) as { hasOfferCatalog: { itemListElement: { itemOffered: { url: string; name: string } }[] } };
  for (const o of ld.hasOfferCatalog.itemListElement) assert.doesNotMatch(`${o.itemOffered.url} ${o.itemOffered.name}`, /pool/i);
});
