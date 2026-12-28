import test from "node:test";
import assert from "node:assert/strict";
import { withByline } from "../lib/byline.ts";
import { contentPageToPage, isRenderable, type ContentPageDoc } from "../lib/content-page.ts";
import { fallbackSettings } from "../content/site.ts";
import { firstText, postJsonLd } from "../lib/seo.ts";

const block = (text: string, extra = {}) => ({ _type: "block", _key: text.slice(0, 6), style: "normal", markDefs: [], children: [{ _type: "span", _key: "s", text, marks: [] }], ...extra });
const answer = "A paver patio on a well-drained base keeps its shape through a Connecticut winter.";
const doc = (...intro: object[]) => ({ _id: "x", path: "/blog/paver-patio-in-winter/", h1: "Paver Patios in Winter", intro }) as unknown as ContentPageDoc;
const authors = fallbackSettings.authors;
const pageOf = (d: ContentPageDoc) => { const x = withByline(d, authors); assert.ok(isRenderable(x)); return contentPageToPage(x, { label: "Free Quote" }); };
const introOf = (d: ContentPageDoc) => pageOf(d).sections[0].atoms.flatMap((a) => (a._type === "rt" ? (a.body as { children: { text: string }[] }[]).map((b) => b.children.map((c) => c.text).join("")) : []));

test("a line that names a site author becomes the page's author and leaves the opening words", () => {
  for (const line of ["By Sebastian Ullrich", "by Sebastian  Ullrich.", "Written by Sebastian Ullrich", "Written by Sebastian Ullrich, owner of Alpha Hardscapes", "By Sebastian Ullrich, Founder & Hardscaping Specialist at Alpha Hardscapes", "By Sebastian Ullrich, founder and hardscaping specialist at Alpha Hardscapes."]) {
    const d = doc(block(answer), block(line));
    assert.deepEqual([pageOf(d).author, pageOf(d).authorSlug], ["Sebastian Ullrich", "sebastian"], line);
    assert.deepEqual(introOf(d), [answer], line);
  }
  // also with the name in bold, and above the opening words
  const bold = { ...block(""), children: [{ _type: "span", _key: "a", text: "By ", marks: [] }, { _type: "span", _key: "b", text: "Sebastian Ullrich", marks: ["strong"] }] };
  assert.deepEqual(introOf(doc(bold, block(answer))), [answer]);
  assert.equal(pageOf(doc(bold, block(answer))).author, "Sebastian Ullrich");
});

test("any other line stays in the text, and the site names nobody by itself", () => {
  for (const line of [
    "By Jane Doe",
    "Reviewed by Sebastian Ullrich",
    "By Sebastian Ullrich and Jane Doe",
    "By Sebastian Ullrich, with Jane Doe",
    "By Sebastian Ullrich, with Jane Doe of Alpha Hardscapes",
    "By Sebastian Ullrich, reviewed by Jane Doe at Alpha Hardscapes",
    "By Sebastian Ullrich, Jane Doe of Alpha Hardscapes",
    "By Sebastian Ullrich, founder at Alpha Hardscapes. Updated October 23, 2026.",
    "By Sebastian Ullrich’s count, most patios need a deeper base.",
    "By spring, most patios have settled.",
  ]) {
    const d = doc(block(answer), block(line));
    assert.equal(pageOf(d).author, undefined, line);
    assert.equal("authorSlug" in pageOf(d), false, line);
    assert.deepEqual(introOf(d), [answer, line]);
  }
  assert.equal(pageOf(doc(block(answer))).author, undefined);
  assert.equal(pageOf(doc(block(answer), block("By Sebastian Ullrich", { listItem: "bullet" }))).author, undefined);
  assert.equal(withByline(null, authors), null);
  // two lines: which one is the author is not for the site to say
  for (const second of ["By Jane Doe", "By Sebastian Ullrich"]) {
    const two = doc(block("By Sebastian Ullrich"), block(answer), block(second));
    assert.equal(withByline(two, authors), two);
  }
  // a half-filled author in the settings, and a page whose only words are the line
  const d = doc(block(answer), block("By Jane Doe"));
  assert.equal(withByline(d, [{ slug: "jane", name: null }, { slug: null, name: "Jane Doe" }]), d);
  const only = doc(block("By Sebastian Ullrich"));
  assert.equal(withByline(only, authors), only);
});

test("Google's data names the same person as on the other articles, and the summary starts with the opening words", () => {
  const page = pageOf(doc(block("By Sebastian Ullrich"), block(answer)));
  const data = postJsonLd(page, fallbackSettings);
  assert.equal(data["@type"], "Article");
  assert.deepEqual(data.author, { "@type": "Person", "@id": "https://alphahardscapes.com/#/schema/person/sebastian", name: "Sebastian Ullrich", url: "https://alphahardscapes.com/author/sebastian/", jobTitle: "Founder & Hardscaping Specialist at Alpha Hardscapes" });
  assert.equal(firstText(page), answer);
});
