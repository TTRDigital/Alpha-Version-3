import test from "node:test";
import assert from "node:assert/strict";
import { applyAddition, findLoose, replaceAcrossSpans } from "../lib/content-page.ts";

// TTR-5656 (the same rule as Ideal, TTR-5654): TTR OS reads the sentence to swap off the live page (entities decoded, spaces collapsed),
// so the stored words can differ only in those ways. Letters and punctuation must still match, and only the first exact sentence changes.

const span = (text: string, marks: string[] = [], _key = text.slice(0, 4)) => ({ _type: "span", _key, text, marks });
const words = (kids: { text?: string }[]) => kids.map((k) => k.text).join("");

test("loose match: spaces, non-breaking spaces, curly quotes and entities; letters and punctuation must still match", () => {
  assert.deepEqual(findLoose("We\u00a0build  patios\nin Cheshire.", "We build patios in Cheshire."), { at: 0, end: 29 });
  assert.ok(findLoose("Sebastian\u2019s crew \u201cAlpha\u201d", "Sebastian's crew \"Alpha\""));
  assert.ok(findLoose("Sebastian's crew", "Sebastian\u2019s crew"), "either side may be curly");
  assert.ok(findLoose("Pavers &amp; walls", "Pavers & walls"), "entities decoded");
  assert.equal(findLoose("We build patios.", "We build patios!"), null, "punctuation still counts");
  assert.equal(findLoose("We build a patio.", "We build patios."), null, "one word off is no match");
  assert.equal(findLoose("anything", "  "), null, "nothing to look for");
});

test("spans: the sentence is found despite double and non-breaking spaces, and only it is replaced", () => {
  const out = replaceAcrossSpans([span("Alpha Hardscapes\u00a0builds  patios in Cheshire, CT. "), span("Call today.")], "Alpha Hardscapes builds patios in Cheshire, CT.", "New opening words.");
  assert.ok(out);
  assert.equal(words(out!), "New opening words. Call today.");
});

test("spans: across a link with a curly apostrophe, the marks before and after are kept", () => {
  const kids = [span("Read our "), span("owner\u2019s guide", ["lnk"]), span(" to pavers before you start. More words.")];
  const out = replaceAcrossSpans(kids, "Read our owner's guide to pavers before you start.", "A new sentence.");
  assert.ok(out);
  assert.equal(words(out!), "A new sentence. More words.");
  assert.equal(out!.at(-1)!.text, " More words.");
});

test("spans: the first exact sentence only, and a near miss changes nothing", () => {
  assert.equal(words(replaceAcrossSpans([span("Same words. Same words.")], "Same words.", "New.")!), "New. Same words.");
  assert.equal(replaceAcrossSpans([span("We build patios in Cheshire.")], "We build patios in Southington.", "Nope."), null);
});

test("a page addition swaps the opening sentence even when the stored words differ only in spaces and quotes", () => {
  const body = [{ _type: "block", _key: "b1", style: "normal", markDefs: [], children: [span("Alpha\u2019s team builds patios across  Connecticut. "), span("Free estimates.", [], "s2")] }];
  const page = { kind: "page", path: "/patios/", title: "Patios", sections: [{ _key: "hero", atoms: [{ _type: "hdg", _key: "h", level: 1, text: "Patios" }, { _type: "rt", _key: "r", body }] }] };
  const out = applyAddition(page as never, { _id: "drafts.pa", path: "/patios/", firstSentence: { from: "Alpha's team builds patios across Connecticut.", to: "Patio builders across Connecticut." } });
  const rt = (out.sections[0].atoms as { _type: string; body?: { children: { text: string }[] }[] }[]).find((a) => a._type === "rt")!;
  assert.equal(words(rt.body![0].children), "Patio builders across Connecticut. Free estimates.");
});
