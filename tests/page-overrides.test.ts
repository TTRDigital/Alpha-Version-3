import test from "node:test";
import assert from "node:assert/strict";
import { applyPageOverrides, sectionOf } from "../lib/page-overrides.ts";
import { fallbackPages } from "../content/site.ts";
import type { Page } from "../lib/types.ts";

// TTR-6281: words Kia approved for a page built in code (its main heading, new sections) come from the page's photoSwaps document, not a code change.

const block = (text: string) => ({ _type: "block", _key: text.slice(0, 5), style: "normal", markDefs: [], children: [{ _type: "span", _key: "s", text, marks: [] }] });
const page = (): Page => ({
  _id: "p", kind: "page", title: "Patios in Cheshire CT", path: "/patios/", seo: { title: "Patios", description: "We build patios in Cheshire." },
  sections: [
    { _key: "hero", atoms: [{ _type: "hdg", _key: "h1", level: 1, text: "Patios in Cheshire" }, { _type: "rt", _key: "t", body: [block("We build patios in Cheshire.")] as never }] },
    { _key: "why", atoms: [{ _type: "hdg", _key: "h2", level: 2, text: "Why pavers" }, { _type: "rt", _key: "t2", body: [block("Pavers last for decades.")] as never }] },
    { _key: "reviews", atoms: [{ _type: "reviews", _key: "r" } as never] },
  ],
});
const h1s = (p: Page) => p.sections.flatMap((s) => s.atoms).filter((a) => a._type === "hdg" && a.level === 1).map((a) => (a as { text: string }).text);

test("an empty document changes nothing, on every built-in page", () => {
  for (const p of fallbackPages) {
    for (const o of [undefined, null, {}, { h1: null, addedSections: [] }, { h1: "   ", addedSections: [{ _key: "x", heading: "", paragraphs: [] }] }]) {
      assert.equal(applyPageOverrides(p, o as never), p, `${p.path} with ${JSON.stringify(o)}`);
    }
  }
});

test("the main heading: the first H1 takes the approved words, and the page keeps exactly one H1", () => {
  const p = applyPageOverrides(page(), { h1: "  Paver patios in Cheshire, CT  " });
  assert.deepEqual(h1s(p), ["Paver patios in Cheshire, CT"]);
  assert.equal(p.title, "Patios in Cheshire CT", "the page title (and so the metadata) stays the built-in one");
  assert.deepEqual(p.seo, page().seo);
  const none: Page = { ...page(), sections: page().sections.slice(1) };
  assert.equal(applyPageOverrides(none, { h1: "New" }), none, "no H1 on the page: none is added");
});

test("an added section: the site's own section shape, after the named heading or after the last body text", () => {
  const sec = { _key: "k1", heading: "Permits in Cheshire", paragraphs: ["Most patios need no permit.", "Walls over 4 feet do."] };
  const p = applyPageOverrides(page(), { addedSections: [sec] });
  assert.deepEqual(p.sections.map((s) => s._key), ["hero", "why", "added-k1", "reviews"], "after the last body text, before the reviews");
  assert.deepEqual(sectionOf(sec), { _key: "added-k1", atoms: [
    { _type: "hdg", _key: "added-k1-h", level: 2, text: "Permits in Cheshire" },
    { _type: "rt", _key: "added-k1-t", body: [
      { _type: "block", _key: "added-k1-p0", style: "normal", markDefs: [], children: [{ _type: "span", _key: "added-k1-s0", text: "Most patios need no permit.", marks: [] }] },
      { _type: "block", _key: "added-k1-p1", style: "normal", markDefs: [], children: [{ _type: "span", _key: "added-k1-s1", text: "Walls over 4 feet do.", marks: [] }] }] },
  ] });
  const q = applyPageOverrides(page(), { addedSections: [{ ...sec, after: "patios in CHESHIRE" }] });
  assert.deepEqual(q.sections.map((s) => s._key), ["hero", "added-k1", "why", "reviews"], "after the section with that heading");
  assert.deepEqual(h1s(q), ["Patios in Cheshire"], "an added section never adds an H1");
});

test("bad entries are left out: no key, no heading, no paragraphs, a bad key, a duplicate", () => {
  const p = applyPageOverrides(page(), { addedSections: [{ _key: "", heading: "X", paragraphs: ["y"] }, { _key: "a", heading: "", paragraphs: ["y"] }, { _key: "b", heading: "X", paragraphs: [] },
    { _key: "bad key!", heading: "X", paragraphs: ["y"] }, { _key: "c", heading: "Ok", paragraphs: ["y"] }, { _key: "c", heading: "Again", paragraphs: ["z"] }] as never });
  assert.deepEqual(p.sections.map((s) => s._key), ["hero", "why", "added-c", "reviews"]);
});
