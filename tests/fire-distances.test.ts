import test from "node:test";
import assert from "node:assert/strict";
import { fireDistances, withFireDistances } from "../content/fire-distances.ts";
import { fallbackPages } from "../content/site.ts";
import type { RichText } from "../lib/types.ts";

type Block = { _type: string; children?: { text?: string }[] };
const paragraphs = (fix: (b: RichText) => RichText) =>
  fallbackPages.flatMap((p) => p.sections.flatMap((s) => s.atoms.flatMap((a) => (a._type === "rt" ? (fix(a.body) as Block[]) : [])))).map((b) => (b.children || []).map((c) => c.text || "").join(""));

test("every correction finds its paragraph once, and only the new one is left", () => {
  const before = paragraphs((b) => b), after = paragraphs(withFireDistances);
  for (const [was, now] of Object.entries(fireDistances)) {
    assert.equal(before.filter((t) => t === was).length, 1, `not found once: ${was}`);
    assert.ok(!after.includes(was), `still there: ${was}`);
    assert.ok(after.includes(now), `new text missing: ${now}`);
  }
  assert.equal(after.filter((t, i) => t !== before[i]).length, Object.keys(fireDistances).length);
});

test("no corrected paragraph gives a wood fire's distance or size without the fire marshal, and the old numbers are gone", () => {
  const measured = Object.values(fireDistances).filter((t) => /\d+ feet (from|across)|\d+ feet clear/.test(t) && /wood fire/.test(t));
  assert.equal(measured.length, 4);
  for (const t of measured) assert.match(t, /ask your town's fire marshal/i);
  for (const t of paragraphs(withFireDistances)) assert.doesNotMatch(t, /10 to 15 feet|48 inches for wood/);
});

test("words changed in the Studio stay as they are", () => {
  const own = [{ _type: "block", _key: "a", children: [{ _type: "span", _key: "b", text: "Give it room. Our own words." }] }] as unknown as RichText;
  assert.deepEqual(withFireDistances(own), own);
});
