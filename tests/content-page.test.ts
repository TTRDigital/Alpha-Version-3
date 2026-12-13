import test from "node:test";
import assert from "node:assert/strict";
import { contentPageToPage, isRenderable, type ContentPageDoc } from "../lib/content-page.ts";

const p = (text: string) => [{ _type: "block", _key: text.slice(0, 6), style: "normal", markDefs: [], children: [{ _type: "span", _key: "s", text, marks: [] }] }];
const quote = { label: "Free Quote", formKey: "100:7fa96b4" };
const photo = { src: "https://cdn.sanity.io/images/x/production/a-1600x1067.jpg", alt: "Paver patio", width: 1600, height: 1067 };

const doc: ContentPageDoc = {
  _id: "drafts.ttr-seo-1",
  title: "Patio Installation Cheshire",
  path: "/patio-installation-cheshire-ct/",
  h1: "Patio Installation in Cheshire, CT",
  intro: p("Alpha Hardscapes builds paver and natural stone patios in Cheshire."),
  heroImage: photo,
  sections: [
    { _key: "a", heading: "Patio Materials", body: p("Pavers, bluestone and natural stone."), cards: [{ title: "Pavers", text: "Many colors." }, { title: "Bluestone", text: "Classic look." }, { title: "Fieldstone" }] },
    { _key: "b", heading: "What Is Included", body: p("Every patio includes a compacted base."), bullets: ["Excavation", " ", "Base", "Edging"] },
    { _key: "c", heading: "", body: p("dropped: no heading") },
  ],
  faqs: [{ question: "How long does a patio take?", answer: p("Most patios take a few days.") }, { question: " " }],
  cta: { heading: "Plan Your Cheshire Patio", text: "Call or ask for a quote." },
  seo: { title: "Patio Installation in Cheshire, CT | Alpha Hardscapes", description: null },
};

test("an engine page needs an address, an H1 and words", () => {
  assert.ok(isRenderable(doc));
  assert.equal(isRenderable(null), false);
  assert.equal(isRenderable({ ...doc, path: "/Bad Path/" }), false);
  assert.equal(isRenderable({ ...doc, path: "/" }), false, "never the home page");
  assert.equal(isRenderable({ ...doc, h1: " " }), false);
  assert.equal(isRenderable({ _id: "x", path: "/x/", h1: "X" }), false, "no words at all");
  assert.equal(isRenderable({ _id: "x", path: "/x/", h1: "X", intro: p("Words.") }), true);
});

test("maps to the site's page shape: banner with H1 (site quote button and phone), sections, cards, FAQ, closing call to action", () => {
  assert.ok(isRenderable(doc));
  const page = contentPageToPage(doc, quote);
  assert.equal(page.kind, "page");
  assert.equal(page.path, "/patio-installation-cheshire-ct/");
  assert.equal(page.heroImage?.src, photo.src);
  const types = page.sections.map((s) => s.atoms.map((a) => (a._type === "hdg" ? `h${a.level}` : a._type)).join(","));
  assert.deepEqual(types, ["h1,rt", "h2,rt,box,box,box", "h2,rt,list", "h2,faq", "h2,rt,btn"]);
  // exactly one H1, first
  assert.equal(page.sections.flatMap((s) => s.atoms).filter((a) => a._type === "hdg" && a.level === 1).length, 1);
  // buttons open the site's quote form
  for (const b of page.sections.flatMap((s) => s.atoms).filter((a) => a._type === "btn")) assert.equal(b._type === "btn" && b.formKey, quote.formKey);
  // empty bullets and questions are dropped
  const list = page.sections[2].atoms.find((a) => a._type === "list");
  assert.equal(list && list._type === "list" && list.items.length, 3);
  const faq = page.sections[3].atoms.find((a) => a._type === "faq");
  assert.equal(faq && faq._type === "faq" && faq.items.length, 1);
  // empty SEO values do not hide the defaults; keys are unique
  assert.deepEqual(page.seo, { title: "Patio Installation in Cheshire, CT | Alpha Hardscapes" });
  const keys = page.sections.flatMap((s) => [s._key, ...s.atoms.map((a) => a._key)]);
  assert.equal(new Set(keys).size, keys.length);
});

test("no banner photo from the engine: the site's pick is used; no CTA given: a default one", () => {
  const fallback = { src: "/images/site/patio.webp", alt: "Patio" };
  assert.ok(isRenderable(doc));
  const page = contentPageToPage({ ...doc, heroImage: null, cta: null }, quote, fallback);
  assert.equal(page.heroImage?.src, fallback.src);
  const last = page.sections[page.sections.length - 1];
  assert.deepEqual(last.atoms.map((a) => a._type), ["hdg", "btn"]);
  assert.equal(last.atoms[1]._type === "btn" && last.atoms[1].label, "Free Quote");
});

test("the page list only takes Sanity documents the site can render (never the old Elementor tree)", async () => {
  const { ALL_PAGES_QUERY, CONTENT_PAGE_QUERY } = await import("../lib/sanity/queries.ts");
  assert.match(ALL_PAGES_QUERY, /\(_type == "contentPage" \|\| count\(sections\) > 0\)/);
  assert.match(CONTENT_PAGE_QUERY, /_type == "contentPage" && path == \$path/);
});
