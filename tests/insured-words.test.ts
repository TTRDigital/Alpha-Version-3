import test from "node:test";
import assert from "node:assert/strict";
import { withInsuredWords } from "../content/insured-words.ts";
import { fallbackPages } from "../content/site.ts";
import { faqJsonLd, visibleFaqs } from "../lib/seo.ts";
import type { Page, Section } from "../lib/types.ts";

const fixed = (p: Page): Page => ({ ...p, sections: p.sections.map(withInsuredWords) });

/** Every text on a page, with where it stands. */
function texts(o: unknown, at = ""): [string, string][] {
  if (typeof o === "string") return [[at, o]];
  return o && typeof o === "object" ? Object.entries(o).flatMap(([k, v]) => texts(v, `${at}/${k}`)) : [];
}

test("only the question on two pages and one sentence in the winter article change", () => {
  const changed = fallbackPages.flatMap((p) => {
    const after = texts(fixed(p));
    return texts(p).flatMap(([at, was], i) => {
      assert.equal(after[i][0], at);
      return after[i][1] === was ? [] : [[p.path, was, after[i][1]]];
    });
  });
  assert.deepEqual(changed.sort(), [
    ["/blog/prepare-patio-for-winter-connecticut/", " and speak with a licensed hardscaper for an on-site quote.", " and speak with a local hardscaper for an on-site quote."],
    ["/frequently-asked-questions/", "Are you licensed and insured?", "Are you insured?"],
    ["/masonry/", "Are you licensed and insured?", "Are you insured?"],
  ]);
});

test("the FAQ data changes with the question", () => {
  for (const path of ["/frequently-asked-questions/", "/masonry/"]) {
    const data = faqJsonLd(visibleFaqs(fixed(fallbackPages.find((p) => p.path === path)!))).mainEntity;
    assert.match(data.find((x) => x.name === "Are you insured?")!.acceptedAnswer.text, /^Yes, Alpha Hardscapes is insured, /);
    assert.ok(!data.some((x) => /licensed/i.test(x.name)), path);
  }
});

test("words changed in the Studio stay as they are", () => {
  const own = { _key: "a", atoms: [
    { _type: "faq", _key: "b", items: [{ _key: "c", question: "Is your team insured?", answer: [] }] },
    { _type: "rt", _key: "d", body: [{ _type: "block", _key: "e", children: [{ _type: "span", _key: "f", text: "Have a licensed electrician check it." }] }] },
  ] } as unknown as Section;
  assert.deepEqual(withInsuredWords(own), own);
});
