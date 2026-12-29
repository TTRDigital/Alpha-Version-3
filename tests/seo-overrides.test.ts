// The SEO fields kept in seo/overrides.json (TTR-5955): which entry a page gets, when its structured data replaces the site's own,
// which pictures get alt text from the file, and that the file wins in the page's metadata.
import test from "node:test";
import assert from "node:assert/strict";
import { overrideAlt, overrideFor, overrideSchema, overrides, pagesWithSchema, pictureKey, type SeoOverrides } from "../lib/seo-overrides.ts";

const BUSINESS = { "@context": "https://schema.org", "@type": "HomeAndConstructionBusiness", name: "A" };
const GRAPH = { "@context": "https://schema.org", "@graph": [{ "@type": "WebPage", name: "B" }] };
const file = (pages: SeoOverrides["pages"]): SeoOverrides => ({ version: 1, pages });

test("the file in the repo is one the site can read: real page addresses and valid structured data", () => {
  assert.equal(overrides.version, 1);
  for (const [path, entry] of Object.entries(overrides.pages)) {
    assert.match(path, /^\/([a-z0-9-]+\/)*$/, path);
    if (entry.jsonLd) assert.ok(overrideSchema(entry), `${path}: structured data`);
  }
});

test("a page gets its own entry, with or without the slash, and no other page's", () => {
  const f = file({ "/": { title: "Home" }, "/patios/": { title: "Patios" }, "/patios/pavers": { title: "Pavers" } });
  assert.equal(overrideFor("/", f).title, "Home");
  assert.equal(overrideFor("/patios", f).title, "Patios");
  assert.equal(overrideFor("/patios/", f).title, "Patios");
  assert.equal(overrideFor("/patios/pavers/", f).title, "Pavers");
  assert.deepEqual(overrideFor("/masonry/", f), {});
  assert.deepEqual(overrideFor("/anything/", file({})), {});
});

test("structured data: one block, a list, and a list with an @graph block", () => {
  for (const v of [BUSINESS, GRAPH, [BUSINESS, { "@type": "BreadcrumbList" }], [BUSINESS, GRAPH]]) assert.deepEqual(overrideSchema({ jsonLd: JSON.stringify(v) }), v);
});

test("structured data that isn't valid, or has a rating, is left out, so the page keeps its own", () => {
  for (const bad of ["", "not json", "{}", "[]", "null", "7", '{"name":"no type"}', '[{"@type":"WebPage"},{"name":"x"}]', '{"@type":"LocalBusiness","aggregateRating":{"ratingValue":5}}'])
    assert.equal(overrideSchema({ jsonLd: bad }), null, bad);
  assert.equal(overrideSchema({ title: "Only a title" }), null);
  const f = file({ "/": { jsonLd: JSON.stringify(BUSINESS) }, "/blog/": { jsonLd: "not json" }, "/about/": { title: "T" }, "/patios/": { jsonLd: JSON.stringify([GRAPH]) } });
  assert.deepEqual(pagesWithSchema(f), ["/", "/patios"]);
});

test("one photo has one key, as stored and as next/image prints it", () => {
  assert.equal(pictureKey("/images/photos/patio.webp"), "/images/photos/patio.webp");
  assert.equal(pictureKey("/_next/image/?url=%2Fimages%2Fphotos%2Fpatio.webp&w=1080&q=75"), "/images/photos/patio.webp");
  assert.equal(pictureKey("https://alphahardscapes.com/_next/image?url=%2Fimages%2Fphotos%2Fpatio.webp&w=640&q=75"), "/images/photos/patio.webp");
  const cdn = "https://cdn.sanity.io/images/p/production/abc-800x600.jpg";
  assert.equal(pictureKey(`/_next/image?url=${encodeURIComponent(`${cdn}?w=1600&auto=format`)}&w=828&q=75`), pictureKey(cdn));
  assert.notEqual(pictureKey("/images/photos/patio.webp"), pictureKey("/images/photos/patio-2.webp"));
});

test("alt text comes from the file by picture, from any page's entry", () => {
  const f = file({ "/": { alt: { "/_next/image?url=%2Fimages%2Fphotos%2Fpatio.webp&w=1080&q=75": "A paver patio with a fire pit" } }, "/masonry/": { alt: { "/images/a.webp": "" } } });
  assert.equal(overrideAlt("/images/photos/patio.webp", f), "A paver patio with a fire pit");
  assert.equal(overrideAlt("/images/a.webp", f), "", "an empty text is no text");
  assert.equal(overrideAlt("/images/other.webp", f), "");
  assert.equal(overrideAlt(undefined, f), "");
});

test("every page prints the file's structured data, and the layout's own blocks can step aside", async () => {
  const { readFileSync } = await import("node:fs");
  const render = readFileSync(new URL("../components/page/render.tsx", import.meta.url), "utf8");
  assert.match(render, /<PageJsonLd path=\{page\.path\} \/>/);
  const layout = readFileSync(new URL("../app/(site)/layout.tsx", import.meta.url), "utf8");
  assert.match(layout, /from "@\/components\/blocks\/JsonLd"/, "the layout's blocks go through JsonLd, which leaves a replaced page alone");
});
