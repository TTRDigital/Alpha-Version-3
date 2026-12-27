import test from "node:test";
import assert from "node:assert/strict";
import { saferAdvice, withSaferAdvice } from "../content/safer-advice.ts";
import { fallbackPages } from "../content/site.ts";
import { visibleFaqs } from "../lib/seo.ts";
import type { Atom, Page, RichText } from "../lib/types.ts";

type Span = { text?: string; marks?: string[] };
const texts = (atoms: Atom[]) => atoms.flatMap((a) => (a._type === "rt" ? [a.body] : a._type === "faq" ? a.items.map((i) => i.answer) : [])).flatMap((b) => (b as { children?: Span[] }[]).map((x) => (x.children || []).map((c) => c.text || "").join("")));
const pageAt = (path: string) => fallbackPages.find((p) => p.path === path)!;
const fixed = (p: Page): Page => ({ ...p, sections: p.sections.map((s) => ({ ...s, atoms: withSaferAdvice(p.path, s.atoms) })) });
const all = (p: Page) => texts(p.sections.flatMap((s) => s.atoms));
const rt = (...children: Span[]) => [{ _type: "rt", _key: "a", body: [{ _type: "block", _key: "b", children: children.map((c, i) => ({ _type: "span", _key: `${i}`, ...c })) }] as unknown as RichText }] as Atom[];
const KITCHEN = "/uncategorized/patio-around-outdoor-kitchen-ct/";

test("every correction finds its words once, on its page only, and changes one paragraph", () => {
  for (const [path, fixes] of Object.entries(saferAdvice)) {
    const page = pageAt(path), before = all(page), after = all(fixed(page));
    for (const [was, now] of fixes) {
      assert.equal(before.filter((t) => t.includes(was)).length, 1, `${path}, not found once: ${was}`);
      assert.equal(after.filter((t) => t.includes(now)).length, 1, `${path}, new words missing: ${now}`);
      if (!now.startsWith(was)) assert.ok(!after.some((t) => t.includes(was)), `${path}, still there: ${was}`);
    }
    assert.deepEqual(all(fixed(fixed(page))), after, "a second pass changes nothing");
  }
  for (const p of fallbackPages) if (!Object.hasOwn(saferAdvice, p.path)) assert.deepEqual(fixed(p), p);
});

test("the answers search engines read change with the page", () => {
  const answer = (path: string, q: RegExp) => visibleFaqs(fixed(pageAt(path))).find((f) => q.test(f.q))!.a;
  assert.match(answer(KITCHEN, /pizza oven/), /never under a wood pergola/);
  assert.match(answer("/chimney-installation-and-repair-connecticut/", /need chimney repair/), /carbon monoxide/);
  assert.match(answer("/blog/leaning-retaining-wall-repair-or-rebuild-connecticut/", /dangerous/), /on the ground above it/);
});

test("a table is corrected both run together and as rows", () => {
  const path = "/uncategorized/hardscape-upgrades-before-fall/", [was, now] = saferAdvice[path][1];
  const table = [{ _type: "rt", _key: "a", body: [{ _type: "table", _key: "t", rows: [{ _key: "r", cells: ["Small kit fire pit", "Possible", was] }] }] as unknown as RichText }] as Atom[];
  const [atom] = withSaferAdvice(path, table) as unknown as { body: { rows: { cells: string[] }[] }[] }[];
  assert.deepEqual(atom.body[0].rows[0].cells, ["Small kit fire pit", "Possible", now]);
});

test("bold labels stay; old words split by bold are still corrected, and not all bold; the Studio's own words stay", () => {
  const [was, now] = saferAdvice[KITCHEN][0];
  const runs = (...c: Span[]) => ((withSaferAdvice(KITCHEN, rt(...c)) as unknown as { body: { children: Span[] }[] }[])[0].body[0].children).map((x) => [x.marks, x.text]);
  assert.deepEqual(runs({ marks: ["strong"], text: "Shade:" }, { marks: [], text: ` ${was}` }), [[["strong"], "Shade:"], [[], ` ${now}`]]);
  assert.deepEqual(runs({ marks: ["strong"], text: was.slice(0, 9) }, { marks: [], text: was.slice(9) }), [[[], now]]);
  assert.deepEqual(runs({ marks: [], text: "Shade the seats." }), [[[], "Shade the seats."]]);
});
