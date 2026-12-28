import test from "node:test";
import assert from "node:assert/strict";
import { withInsuredQuestion } from "../content/insured-question.ts";
import { fallbackPages } from "../content/site.ts";
import { faqJsonLd, visibleFaqs } from "../lib/seo.ts";
import type { FaqAtom, Page, RichText } from "../lib/types.ts";

const fixed = (p: Page): Page => ({
  ...p,
  sections: p.sections.map((s) => ({ ...s, atoms: s.atoms.map((a) => (a._type === "faq" ? { ...a, items: withInsuredQuestion(a.items) } : a)) })),
});

test("the questions page and the masonry page ask only about insurance, with the same answer, also in the FAQ data", () => {
  const changed: string[] = [];
  for (const p of fallbackPages) {
    const before = visibleFaqs(p), after = visibleFaqs(fixed(p));
    assert.deepEqual(after.map((f) => f.a), before.map((f) => f.a), p.path);
    after.forEach((f, i) => { if (f.q !== before[i].q) changed.push(`${p.path} ${before[i].q} > ${f.q}`); });
    assert.doesNotMatch(JSON.stringify(faqJsonLd(after).mainEntity.map((x) => x.name)), /licensed/i, p.path);
  }
  assert.deepEqual(changed.sort(), [
    "/frequently-asked-questions/ Are you licensed and insured? > Are you insured?",
    "/masonry/ Are you licensed and insured? > Are you insured?",
  ]);
});

test("other questions, and one reworded in the Studio, stay as they are", () => {
  const own = ["Is your team insured?", "Do you use licensed electricians?"].map((question, i) => ({ _key: `q${i}`, question, answer: [] as unknown as RichText })) as FaqAtom["items"];
  assert.deepEqual(withInsuredQuestion(own), own);
});
