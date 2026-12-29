import test from "node:test";
import assert from "node:assert/strict";
import { applyTextSwaps, bodyRuns, cleanSwapText, swappableText } from "../lib/text-swaps.ts";
import { fallbackPages } from "../content/site.ts";
import { SWAP_PAGES } from "../scripts/photo-swaps/pages.mjs";
import type { Page } from "../lib/types.ts";

// TTR-6111: the client changes body words on a built-in page from the editing bar. Only paragraphs, list lines and a card's words; never a title,
// heading, question, review, button, link or SEO field.

const span = (text: string, marks: string[] = []) => ({ _type: "span", _key: text.slice(0, 5), text, marks });
const block = (children: unknown[], extra: Record<string, unknown> = {}) => ({ _type: "block", _key: "b", style: "normal", markDefs: [], children, ...extra });
const page = (): Page => ({
  _id: "p", kind: "page", title: "Patios in Cheshire CT", path: "/patios/", seo: { title: "Patios", description: "We build patios in Cheshire." },
  sections: [
    { _key: "hero", atoms: [
      { _type: "hdg", _key: "h1", level: 1, text: "We build patios in Cheshire" },
      { _type: "rt", _key: "t", body: [
        block([span("We build patios in Cheshire. "), span("Free estimates", ["strong"]), span(" for every project you have.")]),
        block([span("Call us about your patio "), span("our contact page link", ["l1"])], { markDefs: [{ _key: "l1", _type: "link", href: "/contact/" }] }),
        block([span("A heading inside the text block")], { style: "h2" }),
      ] as never },
    ] },
    { _key: "more", atoms: [
      { _type: "list", _key: "l", items: [{ _key: "i1", body: [block([span("Pavers laid on a solid base")])] as never }, { _key: "i2", href: "/walls/", body: [block([span("Retaining walls that last for years")])] as never }] },
      { _type: "box", _key: "c1", title: "Patio card title here", text: "Natural stone patios built to last." },
      { _type: "box", _key: "c2", title: "Linked card", text: "Words on a card that links away.", href: "/x/" },
      { _type: "faq", _key: "f", items: [{ _key: "q", question: "How long does a patio take?", answer: [block([span("About one to two weeks usually.")])] as never }] },
      { _type: "reviews", _key: "r", items: [{ _key: "r1", name: "Ann", text: "They did a great job on our patio." }] },
      { _type: "btn", _key: "b", label: "Get a free quote today" },
    ] },
  ],
});
const words = (p: Page) => JSON.stringify(p);

test("body runs: paragraphs, list lines and a card's words; never headings, links, questions, reviews or buttons", () => {
  assert.deepEqual(bodyRuns(page()), ["We build patios in Cheshire. ", " for every project you have.", "Call us about your patio ", "Pavers laid on a solid base", "Natural stone patios built to last."]);
});

test("a swap changes that run only, keeps its spaces and marks around it, and leaves the title and SEO alone", () => {
  const p = page();
  const out = applyTextSwaps(p, { "We build patios in Cheshire. ": "We design and build patios across Cheshire.", "Natural stone patios built to last.": "Stone patios made for decades." });
  const rt = out.sections[0].atoms[1] as { body: { children: { text: string; marks: string[] }[] }[] };
  assert.equal(rt.body[0].children[0].text, "We design and build patios across Cheshire. ", "the trailing space stays, so the bold words stay apart");
  assert.deepEqual(rt.body[0].children[1], { _type: "span", _key: "Free ", text: "Free estimates", marks: ["strong"] });
  assert.equal((out.sections[1].atoms[1] as { text: string }).text, "Stone patios made for decades.");
  assert.equal(out.title, p.title); assert.deepEqual(out.seo, p.seo);
  assert.equal((out.sections[0].atoms[0] as { text: string }).text, "We build patios in Cheshire", "the H1 never changes");
  assert.equal(words(applyTextSwaps(p, {})), words(p));
});

test("never: a heading, a link's words, a linked list line or card, a question or answer, a review, a button", () => {
  const p = page();
  const all: Record<string, string> = {};
  for (const t of ["A heading inside the text block", "our contact page link", "Retaining walls that last for years", "Words on a card that links away.", "About one to two weeks usually.", "They did a great job on our patio.", "Get a free quote today", "Patio card title here", "How long does a patio take?"]) all[t] = "CHANGED WORDS HERE";
  assert.equal(words(applyTextSwaps(p, all)), words(p));
});

test("a stale or empty swap changes nothing; the new words are cleaned", () => {
  const p = page();
  assert.equal(words(applyTextSwaps(p, { "Words that are not on the page": "New words for it" })), words(p));
  assert.equal(words(applyTextSwaps(p, { "Pavers laid on a solid base": "   " })), words(p));
  const out = applyTextSwaps(p, { "Pavers laid on a solid base": "Pavers\n laid\u0000 on gravel" });
  assert.match(JSON.stringify(out.sections[1].atoms[0]), /"Pavers laid on gravel"/);
  assert.equal(cleanSwapText("x".repeat(4001)), null);
  assert.equal(swappableText("Call us"), false, "too short to find once");
  assert.equal(swappableText("Email us at someone@example.com today"), false);
  assert.equal(applyTextSwaps(p, { toString: "x y z" }).sections.length, 2, "an object's own names are not swaps");
});

test("the seeded swaps (each run to the same words) leave every swap page exactly as it is", () => {
  for (const path of SWAP_PAGES) {
    const built = fallbackPages.find((p) => p.path === path);
    assert.ok(built, path);
    const runs = bodyRuns(built);
    assert.ok(runs.length > 5, `${path} has body words`);
    assert.equal(words(applyTextSwaps(built, Object.fromEntries(runs.map((r) => [r, r])))), words(built), path);
  }
});
