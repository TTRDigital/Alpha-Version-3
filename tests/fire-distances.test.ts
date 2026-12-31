import test from "node:test";
import assert from "node:assert/strict";
import { fireDistances, withFireDistances } from "../content/fire-distances.ts";
import { fallbackPages } from "../content/site.ts";
import type { RichText } from "../lib/types.ts";

type Block = { _type: string; children?: { text?: string }[] };
const blocks = (fix: (b: RichText) => RichText) =>
  fallbackPages.flatMap((p) => p.sections.flatMap((s) => s.atoms.flatMap((a) => (a._type === "rt" ? (fix(a.body) as Block[]) : []))));
const paragraphs = (fix: (b: RichText) => RichText) => blocks(fix).map((b) => (b.children || []).map((c) => c.text || "").join(""));
const spans = (fix: (b: RichText) => RichText) => blocks(fix).flatMap((b) => (b.children || []).map((c) => c.text || ""));

test("every correction finds its passage once, and only the new one is left", () => {
  const before = spans((b) => b), after = spans(withFireDistances);
  for (const [was, now] of Object.entries(fireDistances)) {
    assert.equal(before.filter((t) => t.trim() === was).length, 1, `not found once: ${was}`);
    assert.ok(!after.some((t) => t.trim() === was), `still there: ${was}`);
    assert.ok(after.some((t) => t.trim() === now.trim()), `new text missing: ${now}`);
  }
  assert.equal(after.filter((t, i) => t !== before[i]).length, Object.keys(fireDistances).length);
});

test("no corrected paragraph gives a wood fire's distance or size without the fire marshal, and the old numbers are gone", () => {
  const measured = Object.values(fireDistances).filter((t) => /\d+ feet (from|across)|\d+ feet clear/.test(t) && /wood fire/.test(t));
  assert.equal(measured.length, 4);
  for (const t of measured) assert.match(t, /ask your town's fire marshal/i);
  for (const t of paragraphs(withFireDistances)) assert.doesNotMatch(t, /10 to 15 feet|48 inches for wood/);
});

test("a corrected run keeps the bold words and spaces around it", () => {
  const was = "Fire pits can fit compact patios; fireplaces need a dedicated hearth and clearance for the chimney.";
  const body = [{ _type: "block", _key: "a", children: [{ _type: "span", _key: "b", marks: ["strong"], text: "How much space do you have?" }, { _type: "span", _key: "c", marks: [], text: ` ${was}` }] }] as unknown as RichText;
  const [block] = withFireDistances(body) as unknown as { children: { marks: string[]; text: string }[] }[];
  assert.deepEqual(block.children.map((c) => [c.marks, c.text]), [[["strong"], "How much space do you have?"], [[], ` ${fireDistances[was]}`]]);
});

test("a paragraph with bold words is still corrected, and the new one isn't all bold", () => {
  const [was, now] = Object.entries(fireDistances)[0];
  const body = [{ _type: "block", _key: "a", children: [{ _type: "span", _key: "b", marks: ["strong"], text: was.slice(0, 13) }, { _type: "span", _key: "c", marks: [], text: was.slice(13) }] }] as unknown as RichText;
  const [block] = withFireDistances(body) as unknown as { children: { marks: string[]; text: string }[] }[];
  assert.deepEqual(block.children.map((c) => [c.marks, c.text]), [[[], now]]);
});

test("words changed in the Studio stay as they are", () => {
  const own = [{ _type: "block", _key: "a", children: [{ _type: "span", _key: "b", text: "Give it room. Our own words." }] }] as unknown as RichText;
  assert.deepEqual(withFireDistances(own), own);
});
