import test from "node:test";
import assert from "node:assert/strict";
import { fallbackPages, fallbackSettings } from "../content/site.ts";
import { TEXTING_UPDATED, TEXTING_WORDS, withTextingWords } from "../content/texting.ts";
import { quoteFields } from "../lib/forms.ts";
import type { Page } from "../lib/types.ts";

type B = { style?: string; children?: { text?: string }[] };
const page = (path: string) => fallbackPages.find((p) => p.path === path)!;
const lines = (p: Page) => p.sections.flatMap((s) => s.atoms.flatMap((a) => (a._type === "rt" ? (a.body as B[]) : []))).map((b) => [b.style, (b.children || []).map((c) => c.text || "").join("")] as const);

for (const [path, n] of [["/privacy-policy/", 9], ["/terms-and-conditions/", 8]] as const) {
  test(`${path}: the texting section sits before Contact Us, everything else stays`, () => {
    const before = lines(page(path)), after = lines(withTextingWords(page(path)));
    const at = after.findIndex(([, t]) => t === `${n}. ${TEXTING_WORDS[path].heading}`);
    assert.ok(at > 0);
    assert.deepEqual(after[at], ["h3", `${n}. ${TEXTING_WORDS[path].heading}`]);
    assert.deepEqual(after[at + 1], ["normal", TEXTING_WORDS[path].text]);
    assert.deepEqual(after[at + 2], ["h3", `${n + 1}. Contact Us`]);
    const rest = after.filter((_, i) => i !== at && i !== at + 1).map(([s, t]) => [s, t.replace(`${n + 1}. Contact Us`, `${n}. Contact Us`).replace(TEXTING_UPDATED, "12/04/2025")]);
    assert.deepEqual(rest, before.map(([s, t]) => [s, t]));
  });

  test(`${path}: has what carriers look for`, () => {
    const t = TEXTING_WORDS[path].text;
    for (const re of [/Message frequency varies/, /Message and data rates may apply/, /STOP/, /HELP/]) assert.match(t, re);
  });
}

test("mobile numbers are never shared, and the words match what the consent box asks for", () => {
  assert.match(TEXTING_WORDS["/privacy-policy/"].text, /never sell or share your mobile number or your texting consent/);
  const box = quoteFields(fallbackSettings.forms[0]).fields.find((f) => f.type === "acceptance")!.text!;
  for (const w of Object.values(TEXTING_WORDS)) assert.equal(/marketing messages/.test(w.text), /marketing/.test(box));
});

test("the pages keep the words after a move into Sanity, and are not given them twice", () => {
  const once = withTextingWords(page("/privacy-policy/"));
  assert.equal(withTextingWords(once), once, "a page with the section is left alone");
  const noNumbers = JSON.parse(JSON.stringify(page("/privacy-policy/")).replace("9. Contact Us", "Questions")) as Page;
  assert.equal(lines(withTextingWords(noNumbers)).at(-1)?.[1], TEXTING_WORDS["/privacy-policy/"].text, "no numbered Contact Us: at the end");
});

test("no other page changes, and the source copy is not altered", () => {
  const before = JSON.stringify(fallbackPages);
  for (const p of fallbackPages) if (!TEXTING_WORDS[p.path]) assert.equal(withTextingWords(p), p, p.path);
  withTextingWords(page("/privacy-policy/"));
  assert.equal(JSON.stringify(fallbackPages), before);
  assert.equal(withTextingWords(undefined), undefined);
});
