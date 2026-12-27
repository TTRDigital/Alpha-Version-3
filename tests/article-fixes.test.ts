import test from "node:test";
import assert from "node:assert/strict";
import { articleFixes, withArticleFixes } from "../content/article-fixes.ts";
import { fallbackPages } from "../content/site.ts";
import type { Page } from "../lib/types.ts";

type Block = { _type: string; _key: string; style?: string; children?: { text: string; marks?: string[] }[]; markDefs?: { _key: string; href: string }[]; rows?: { cells: string[] }[] };
const blocksOf = (p: Page) => p.sections.flatMap((s) => s.atoms.flatMap((a) => (a._type === "rt" ? (a.body as unknown as Block[]) : [])));
const textOf = (b: Block) => (b.children || []).map((c) => c.text).join("");
const pageAt = (path: string) => {
  const p = fallbackPages.find((x) => x.path === path);
  assert.ok(p, `no page ${path}`);
  return p;
};
const fixed = Object.keys(articleFixes).map((path) => ({ path, before: pageAt(path), after: withArticleFixes(pageAt(path)) }));

test("every correction finds its text, and the old text is gone afterwards", () => {
  for (const { path, before, after } of fixed) {
    const old = blocksOf(before).map((b) => textOf(b).replaceAll("\u0019", "")), now = blocksOf(after).map(textOf);
    for (const [was, to] of articleFixes[path].text || []) {
      assert.ok(old.some((t) => t.includes(was)), `${path}: not found: ${was}`);
      const words = to.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
      if (!words.includes(was)) assert.ok(!now.some((t) => t.includes(was)), `${path}: still there: ${was}`);
      if (words) assert.ok(now.some((t) => t.includes(words)), `${path}: new text missing: ${words}`);
    }
  }
});

test("every table replaces the line it had run into, with the same words except in the cells that are corrected", () => {
  for (const { path, before, after } of fixed) {
    const tables = blocksOf(after).filter((b) => b._type === "table");
    assert.equal(tables.length, articleFixes[path].tables?.length || 0, path);
    const changed = (articleFixes[path].tables || []).flat(2).filter((c) => typeof c !== "string");
    for (const [was, now] of changed) assert.ok(tables.some((t) => t.rows!.some((r) => r.cells.includes(now) && !r.cells.includes(was))), `${path}: not corrected: ${was}`);
    const old = (c: string) => changed.find(([, now]) => now === c)?.[0] ?? c;
    for (const t of tables) {
      const line = blocksOf(before).find((b) => b._key === t._key);
      assert.equal(t.rows!.flatMap((r) => r.cells.map(old)).join("").replace(/\s/g, ""), textOf(line!).replace(/\s/g, ""), path);
      assert.equal(new Set(t.rows!.map((r) => r.cells.length)).size, 1, `${path}: rows of different lengths`);
    }
  }
  assert.equal(fixed.flatMap(({ after }) => blocksOf(after)).filter((b) => b._type === "table").length, 10);
});

test("no writer's notes, raw link code, run-together table or empty heading in any post", () => {
  const notes = /href=|\bSEO\b|mid-funnel|pillar page|internal (resources|references)|\((mechanism|use these)|Reddit-sourced|aggregated from|trophy|\b(this|our|the|same) site(’s)? (guide|guidance|already|maintains|existing|we)|on (the|our|this) site (show|note|fall|already)|local guide|table above to choose|\$\d+and |[a-z]\$\d[\d,]* to \$[\d,]+[A-Z]|\u0019/;
  for (const p of fallbackPages.filter((x) => x.kind === "post").map(withArticleFixes)) {
    const blocks = blocksOf(p);
    for (const b of blocks) assert.doesNotMatch(textOf(b), notes, p.path);
    blocks.forEach((b, i) => {
      if (b.style !== "h2") return;
      const next = blocks[i + 1];
      assert.ok(next && next.style !== "h2", `${p.path}: nothing under "${textOf(b)}"`);
    });
  }
});

test("links in the corrected articles lead somewhere, and none is left without its address", () => {
  const paths = new Set(fallbackPages.map((p) => p.path));
  for (const { path, after } of fixed) for (const b of blocksOf(after)) {
    const defs = new Map((b.markDefs || []).map((d) => [d._key, d.href]));
    for (const c of b.children || []) for (const m of c.marks || []) if (m !== "strong" && m !== "em") assert.ok(defs.has(m), `${path}: link without address: ${c.text}`);
    for (const href of defs.values()) assert.match(href, /^(https:\/\/[a-z.]+\/|tel:\+|\/)/, path);
  }
  for (const { text = [] } of Object.values(articleFixes)) for (const [, now] of text) for (const [, href] of now.matchAll(/\]\((\/[^)]*)\)/g)) assert.ok(paths.has(href), `no page ${href}`);
});

const post = (...children: { text: string; marks?: string[] }[]): Page =>
  ({ path: "/blog/pool-patio-materials-connecticut/", sections: [{ _key: "s", atoms: [{ _type: "rt", _key: "a", body: [{ _type: "block", _key: "b", style: "normal", markDefs: [], children: children.map((c, i) => ({ _type: "span", _key: `c${i}`, marks: [], ...c })) }] }] }] }) as unknown as Page;

test("words around a correction keep their bold, and a line someone has reworded stays as it is", () => {
  const [b] = blocksOf(withArticleFixes(post({ text: "Note: ", marks: ["strong"] }, { text: "A third user described stains." }, { text: " Seal it.", marks: ["em"] })));
  assert.deepEqual(b.children!.map((c) => [c.text, c.marks]), [["Note: ", ["strong"]], ["A third described", []], [" stains.", []], [" Seal it.", ["em"]]]);
  const mine = post({ text: "A third owner described stains." });
  assert.deepEqual(blocksOf(withArticleFixes(mine))[0].children!.map((c) => c.text), ["A third owner described stains."]);
});

test("pages without corrections come back untouched", () => {
  const home = pageAt("/");
  assert.equal(withArticleFixes(home), home);
});
