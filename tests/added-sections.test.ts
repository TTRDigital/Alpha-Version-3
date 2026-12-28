import test from "node:test";
import assert from "node:assert/strict";
import { addedSections, withAddedSections } from "../content/added-sections.ts";
import { fallbackPages } from "../content/site.ts";
import { visibleFaqs } from "../lib/seo.ts";
import type { Page } from "../lib/types.ts";

const pageAt = (path: string) => fallbackPages.find((p) => p.path === path)!;
const KITCHENS = "/outdoor-kitchens-connecticut/", MASONRY = "/masonry/", IDEAS = "/blog/small-backyard-patio-ideas-connecticut/";
type Block = { _key: string; style?: string; markDefs?: { _key: string; href?: string }[]; children?: { text?: string; marks?: string[] }[] };
const blocks = (p: Page) => p.sections.flatMap((s) => s.atoms).flatMap((a) => (a._type === "rt" ? a.body : a._type === "faq" ? a.items.flatMap((i) => i.answer) : [])) as unknown as Block[];
const textOf = (b: Block) => (b.children || []).map((c) => c.text || "").join("");
const added = (path: string) => { const was = new Set(blocks(pageAt(path))); return blocks(withAddedSections(pageAt(path))).filter((b) => !was.has(b)); };
const heads = (p: Page) => p.sections.map((s) => s.atoms.flatMap((a) => (a._type === "hdg" ? [a.text.replace(/\s+/g, " ")] : [])).join(" | "));

test("each page gets its section once, keeps everything it had, and no other page changes", () => {
  assert.deepEqual(Object.keys(addedSections).sort(), [IDEAS, MASONRY, KITCHENS].sort());
  for (const p of fallbackPages) {
    const now = withAddedSections(p);
    if (!Object.hasOwn(addedSections, p.path)) { assert.equal(now, p); continue; }
    assert.ok(added(p.path).length > 5, p.path);
    assert.deepEqual(blocks(now).filter((b) => blocks(p).includes(b)), blocks(p), `${p.path} keeps its own text, in order`);
    assert.equal(withAddedSections(now), now, `${p.path}: a page that has the section gets no second one`);
    const keys = now.sections.flatMap((s) => [s._key, ...s.atoms.map((a) => a._key)]);
    assert.equal(new Set(keys).size, keys.length, `${p.path}: keys are unique`);
  }
});

test("the sections stand where they belong", () => {
  assert.deepEqual(heads(withAddedSections(pageAt(KITCHENS))).slice(0, 2), ["Custom Outdoor Kitchens in Connecticut", "Outdoor Kitchens in Cheshire, CT"]);
  assert.deepEqual(heads(withAddedSections(pageAt(MASONRY))).slice(1, 3), ["Crafting Beautiful Outdoor Spaces", "Masonry Contractor in Connecticut"]);
  const h2s = blocks(withAddedSections(pageAt(IDEAS))).filter((b) => b.style === "h2").map(textOf);
  assert.equal(h2s[h2s.indexOf("Sitting walls and multi-use edges") - 1], "More backyard patio ideas for Connecticut homes");
});

test("a page that says it already, or that has been rewritten, stays as it is, and a new title changes nothing", () => {
  const hdg = (text: string, level = 2) => ({ _type: "hdg" as const, _key: "new", level, text });
  for (const [path, own] of [[KITCHENS, "Outdoor Kitchens in Cheshire, CT"], [MASONRY, "Masonry near you in Connecticut"], [IDEAS, "Backyard Patio Ideas for Connecticut Homes"]]) {
    const page = pageAt(path), has = { ...page, sections: [...page.sections, { _key: "own", atoms: [hdg(own)] }] };
    assert.equal(withAddedSections(has), has, path);
    const rewritten = { ...page, sections: [{ _key: "own", atoms: [hdg(own, 1), hdg("Something else")] }] };
    assert.equal(withAddedSections(rewritten), rewritten, path);
  }
  const page = pageAt(KITCHENS), titled = { ...page, sections: page.sections.map((s) => ({ ...s, atoms: s.atoms.map((a) => (a._type === "hdg" && a.level === 1 ? { ...a, text: "Outdoor Kitchens in Cheshire, CT" } : a)) })) };
  assert.equal(withAddedSections(titled).sections.length, page.sections.length + 1);
});

test("links lead to pages of this site, and the words leave out prices, phone numbers and claims", () => {
  const paths = new Set(fallbackPages.map((p) => p.path));
  for (const path of Object.keys(addedSections)) for (const b of added(path)) {
    for (const m of b.markDefs || []) assert.ok(m.href && paths.has(m.href), `${path}: ${m.href}`);
    for (const c of b.children || []) for (const k of c.marks || []) assert.ok(b.markDefs?.some((m) => m._key === k), `${path}: ${k}`);
    assert.doesNotMatch(textOf(b), /\$|\(?\d{3}\)?[ -]\d{3}-\d{4}|energy|chimney|licensed|]\(/i, textOf(b));
  }
});

test("where a grill is placed, the distance and the roof rule stand beside it", () => {
  const kitchen = visibleFaqs(withAddedSections(pageAt(KITCHENS))).find((f) => /Where should the kitchen go/.test(f.q))!.a;
  const idea = added(IDEAS).map(textOf).find((t) => t.startsWith("If you like to cook outside"))!;
  for (const t of [kitchen, idea]) { assert.match(t, /at least 10 feet from your house or any building/); assert.match(t, /Never put a grill or oven under a wood pergola/); }
});
