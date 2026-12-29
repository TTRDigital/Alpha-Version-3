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

test("the page list: an engine page under /blog/ is a blog post without a date, any other engine page and a draft stay pages", async () => {
  const { ALL_PAGES_QUERY } = await import("../lib/sanity/queries.ts");
  const article = '_type == "contentPage" && string::startsWith(path, "/blog/") && path != "/blog/" && !(coalesce(_originalId, _id) in path("drafts.**"))';
  assert.ok(ALL_PAGES_QUERY.includes(`${article} => "post", _type == "contentPage" => "page"`));
  assert.ok(ALL_PAGES_QUERY.includes(`"categories": select(${article} => ["blog"], categories)`), "listed under /category/blog/ too");
  assert.ok(ALL_PAGES_QUERY.includes(`"created": select(${article} => _createdAt)`), "its own name, so that it is never shown as the article's date");
});

test("page addition: H1, opening words and new sections on top of a built-in page, closing FAQ and CTA kept last", async () => {
  const { applyAddition, hasAddition } = await import("../lib/content-page.ts");
  const { fallbackPages } = await import("../content/site.ts");
  const base = fallbackPages.find((x) => x.path === "/fire-features-connecticut/")!;
  assert.equal(hasAddition({ _id: "a" }), false, "an empty addition changes nothing");
  assert.equal(hasAddition({ _id: "a", sections: [{ heading: "", body: p("no heading") }] }), false);
  const add = { _id: "drafts.a", path: base.path, h1: "Fire Pits and Fireplaces in Connecticut", intro: p("New opening words."), sections: [{ _key: "n1", heading: "Gas or Wood?", body: p("Both, built to code."), bullets: ["Gas", "Wood"] }] };
  assert.ok(hasAddition(add));
  const page = applyAddition(base, add);
  const atoms = page.sections.flatMap((s) => s.atoms);
  const h1s = atoms.filter((a) => a._type === "hdg" && a.level === 1);
  assert.equal(h1s.length, 1);
  assert.equal(h1s[0]._type === "hdg" && h1s[0].text, add.h1);
  const hero = page.sections.find((s) => s.atoms.some((a) => a._type === "hdg" && a.level === 1))!;
  assert.ok(hero.atoms.some((a) => a._key === "addition-intro"), "opening words under the banner");
  assert.equal(hero.atoms.filter((a) => a._type === "rt").length, 1, "the new opening words replace the old ones there");
  const at = page.sections.findIndex((s) => s._key === "add-n1");
  assert.ok(at > 0, "new section added");
  for (const s of page.sections.slice(at + 1)) assert.ok(s.atoms.some((a) => a._type === "faq" || a._type === "btn"), "only the closing FAQ / CTA after it");
  assert.equal(page.sections.length, base.sections.length + 1);
  // nothing else changed, and the built-in page itself is untouched
  const strip = (x: typeof base) => JSON.stringify(x.sections.filter((s) => s._key !== "add-n1").map((s) => s.atoms.filter((a) => a._type !== "rt" || a._key !== "addition-intro").filter((a) => !(a._type === "hdg" && a.level === 1))));
  assert.ok(strip(page).length <= strip(base).length);
  assert.ok(!base.sections.some((s) => s._key === "add-n1") && base.sections.flatMap((s) => s.atoms).some((a) => a._type === "hdg" && a.level === 1 && a.text !== add.h1));
  const keys = page.sections.flatMap((s) => [s._key, ...s.atoms.map((a) => a._key)]);
  assert.equal(new Set(keys).size, keys.length, "unique keys");
});

test("page addition: one sentence changed in the opening words, a new sentence in front; a stale 'from' changes nothing", async () => {
  const { applyAddition, hasAddition } = await import("../lib/content-page.ts");
  const { fallbackPages } = await import("../content/site.ts");
  const base = fallbackPages.find((x) => x.path === "/fire-features-connecticut/")!;
  type Span = { text?: string };
  const firstText = (pg: typeof base) => {
    for (const s of pg.sections) for (const a of s.atoms) if (a._type === "rt") { const t = (a.body as unknown as { children?: Span[] }[]).flatMap((b) => b.children || []).map((c) => c.text || "").join(""); if (t.trim()) return t; }
    return "";
  };
  const original = firstText(base);
  const span = (base.sections.flatMap((s) => s.atoms).find((a) => a._type === "rt" && firstText({ ...base, sections: [{ _key: "x", atoms: [a] }] }).trim()) as { body: { children?: Span[] }[] }).body.flatMap((b) => b.children || []).find((c) => (c.text || "").length > 20)!.text!;
  const from = span.slice(0, 20);
  const changed = applyAddition(base, { _id: "a", firstSentence: { from, to: "REPLACED WORDS" } });
  assert.equal(firstText(changed), original.replace(from, "REPLACED WORDS"));
  const stale = { _id: "a", firstSentence: { from: "text that is not on the page", to: "x" } };
  assert.ok(hasAddition(stale));
  assert.equal(JSON.stringify(applyAddition(base, stale).sections), JSON.stringify(base.sections), "not found: page unchanged");
  const led = applyAddition(base, { _id: "a", leadSentence: "A new first sentence." });
  assert.equal(firstText(led), `A new first sentence. ${original}`);
  assert.equal(firstText(base), original, "the built-in page itself is untouched");
});

test("page addition on a blog post: the new H1 is the title, sections join the post's text, sentences change in place", async () => {
  const { applyAddition } = await import("../lib/content-page.ts");
  const { fallbackPages } = await import("../content/site.ts");
  const base = fallbackPages.find((x) => x.path === "/blog/leaning-retaining-wall-repair-or-rebuild-connecticut/")!;
  assert.equal(base.kind, "post");
  const before = JSON.stringify(base);
  type B = { style?: string; listItem?: string; children?: { text?: string }[] };
  const bodyOf = (pg: typeof base) => pg.sections.flatMap((s) => s.atoms).filter((a) => a._type === "rt").flatMap((a) => (a._type === "rt" ? (a.body as unknown as B[]) : []));
  const n = bodyOf(base).length;
  const page = applyAddition(base, { _id: "a", h1: "Is Your Retaining Wall Leaning?", leadSentence: "Lead.", sections: [{ _key: "p1", heading: "When to Call", body: p("Call when it moves."), bullets: ["Cracks", "Bulges"] }] });
  assert.equal(page.title, "Is Your Retaining Wall Leaning?");
  assert.equal(page.sections.length, base.sections.length, "no loose sections under the post");
  const body = bodyOf(page);
  assert.equal(body.length, n + 4, "H2, paragraph and two bullets added to the text");
  const at = body.findIndex((b) => b.style === "h2" && b.children?.[0].text === "When to Call");
  assert.ok(at > 0);
  assert.deepEqual(body.slice(at + 2, at + 4).map((b) => b.listItem), ["bullet", "bullet"]);
  const next = body.slice(at + 4).find((b) => b.style === "h2");
  assert.match(next?.children?.map((c) => c.text).join("") || "", /^Frequently asked questions/, "placed before the post's questions and closing call to action");
  const withText = body.filter((b) => (b.children || []).some((c) => (c.text || "").trim()));
  assert.match(withText[0].children?.map((c) => c.text).join("") || "", /^By Sebastian/, "the byline stays first");
  assert.equal(withText[1].children?.[0].text, "Lead. ", "the lead sentence opens the article's first paragraph");
  assert.equal(JSON.stringify(base), before, "the built-in post itself is untouched");
  assert.equal(JSON.stringify(applyAddition(base, { _id: "a", firstSentence: { from: "not on this page at all", to: "x" } })), JSON.stringify({ ...base, title: base.title }), "stale from: unchanged");
});

test("on a post, firstSentence and leadSentence act on the article's first paragraph, never the byline or a heading", async () => {
  const { applyAddition } = await import("../lib/content-page.ts");
  const { fallbackPages } = await import("../content/site.ts");
  type B = { style?: string; listItem?: string; children?: { text?: string; marks?: string[] }[] };
  const rt = (pg: { sections: { atoms: { _type: string }[] }[] }) => (pg.sections.flatMap((s) => s.atoms).find((a) => a._type === "rt") as unknown as { body: B[] }).body;
  const textOf = (b: B) => (b.children || []).map((c) => c.text || "").join("");
  const isByline = (b: B) => /^By /.test(textOf(b)) && (b.children || []).every((c) => (c.marks || []).includes("em"));
  for (const path of ["/blog/small-backyard-patio-ideas-connecticut/", "/blog/leaning-retaining-wall-repair-or-rebuild-connecticut/", "/blog/patio-installation-cost-connecticut-cost-guide/"]) {
    const base = fallbackPages.find((x) => x.path === path)!;
    const body = rt(base);
    const fi = body.findIndex((b) => (b.style || "normal") === "normal" && !b.listItem && textOf(b).trim() && !isByline(b));
    const from = body[fi].children![0].text!.trim().slice(0, 18);
    const after = rt(applyAddition(base, { _id: "a", firstSentence: { from, to: "NEW WORDS" } }));
    assert.ok(textOf(after[fi]).includes("NEW WORDS"), `${path}: first paragraph changed`);
    after.forEach((b, i) => { if (i !== fi) assert.equal(textOf(b), textOf(body[i]), `${path}: block ${i} untouched`); });
    const led = rt(applyAddition(base, { _id: "a", leadSentence: "Lead." }));
    assert.ok(textOf(led[fi]).startsWith("Lead. "), `${path}: lead opens the first paragraph`);
    const by = body.find(isByline);
    if (by) assert.equal(JSON.stringify(rt(applyAddition(base, { _id: "a", firstSentence: { from: textOf(by).slice(0, 15), to: "X" } }))), JSON.stringify(body), `${path}: byline-only match changes nothing`);
  }
});

test("firstSentence matches across bold and link spans (small backyard post), keeping the marks around it", async () => {
  const { applyAddition } = await import("../lib/content-page.ts");
  const { fallbackPages } = await import("../content/site.ts");
  type S = { _type: string; text?: string; marks?: string[] };
  type B = { style?: string; children?: S[] };
  const base = fallbackPages.find((x) => x.path === "/blog/small-backyard-patio-ideas-connecticut/")!;
  const body = (pg: typeof base) => (pg.sections[0].atoms.find((a) => a._type === "rt") as unknown as { body: B[] }).body;
  const fi = body(base).findIndex((b) => (b.style || "normal") === "normal" && (b.children || []).some((c) => (c.text || "").trim()));
  const kids = body(base)[fi].children!;
  const joined = kids.map((c) => c.text || "").join("");
  const sentence = joined.slice(0, joined.indexOf(". ") + 1);
  assert.ok(kids.length > 1 && !kids.some((c) => (c.text || "").includes(sentence)), "the sentence really crosses spans");
  const out = body(applyAddition(base, { _id: "a", firstSentence: { from: sentence, to: "NEW APPROVED SENTENCE." } }))[fi].children!;
  const text = out.map((c) => c.text || "").join("");
  assert.equal(text, "NEW APPROVED SENTENCE." + joined.slice(sentence.length), "approved words show, the rest of the paragraph is unchanged");
  const tail = joined.slice(sentence.length);
  const keptMarks = out.filter((c) => c.text && tail.includes(c.text)).flatMap((c) => c.marks || []);
  assert.ok(keptMarks.length > 0, "links/bold after the sentence keep their marks");
  assert.equal(out.find((c) => c.text === "NEW APPROVED SENTENCE.")?.marks?.length, 0, "new words are plain text");
});

test("on a post, added sections go before its FAQ (patio installation cost: before 'Frequently Asked Questions', not before 'Conclusion')", async () => {
  const { applyAddition } = await import("../lib/content-page.ts");
  const { fallbackPages } = await import("../content/site.ts");
  type B = { style?: string; children?: { text?: string }[] };
  const h2s = (pg: { sections: { atoms: { _type: string }[] }[] }) => (pg.sections.flatMap((s) => s.atoms).filter((a) => a._type === "rt") as unknown as { body: B[] }[]).flatMap((a) => a.body).filter((b) => b.style === "h2").map((b) => (b.children || []).map((c) => c.text || "").join(""));
  const base = fallbackPages.find((x) => x.path === "/blog/patio-installation-cost-connecticut-cost-guide/")!;
  const heading = "What affects paver patios cost in Connecticut?";
  const list = h2s(applyAddition(base, { _id: "a", sections: [{ _key: "d198e453", heading, body: p("Base depth, access and material.") }] }));
  const at = list.indexOf(heading);
  assert.equal(list[at + 1], "Frequently Asked Questions");
  assert.equal(list[list.length - 1], "Conclusion");
  // a post with a "Common questions …" section, and one with no questions section (closing call to action rule)
  const fall = fallbackPages.find((x) => x.path === "/uncategorized/hardscape-upgrades-before-fall/")!;
  const l2 = h2s(applyAddition(fall, { _id: "a", sections: [{ _key: "x", heading: "NEW", body: p("x") }] }));
  assert.match(l2[l2.indexOf("NEW") + 1], /^Common questions/);
});
