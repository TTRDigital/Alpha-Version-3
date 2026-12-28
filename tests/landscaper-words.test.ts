import test from "node:test";
import assert from "node:assert/strict";
import { withLocalLandscaper } from "../content/landscaper-words.ts";
import { fallbackPages } from "../content/site.ts";
import type { RichText } from "../lib/types.ts";

type Block = { children?: { text?: string }[] };
const texts = (body: RichText) => (body as Block[]).map((b) => (b.children || []).map((c) => c.text || "").join(""));

test("one sentence in the backyard remodeling article changes, and nothing else", () => {
  const changed = fallbackPages.flatMap((p) => p.sections.flatMap((s) => s.atoms).flatMap((a) => {
    if (a._type !== "rt") return [];
    const after = withLocalLandscaper(a.body);
    const was = texts(a.body);
    const now = texts(after);
    assert.equal(now.length, was.length);
    return was.flatMap((t, i) => (t === now[i] ? [] : [[p.path, t.replace("a licensed landscaper can", "a local landscaper can") === now[i]]]));
  }));
  assert.deepEqual(changed, [["/blog/backyard-remodel-ideas-connecticut/", true]]);
});

test("advice on licensed trades and words changed in the Studio stay as they are", () => {
  const own = [{ _type: "block", children: [{ _type: "span", text: "Have a licensed electrician check it, and ask a licensed landscaper about the slope." }] }, { _type: "table", rows: [] }] as unknown as RichText;
  assert.deepEqual(withLocalLandscaper(own), own);
});
