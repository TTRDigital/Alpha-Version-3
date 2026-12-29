import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { blockTexts, cleanHref, parseHtmlBlock, restoreHtmlBlocks, type HtmlNode } from "../lib/html-block.ts";
import { fallbackPages } from "../content/site.ts";

// TTR-6111: the old WordPress tables, lists of links and buttons were flattened into one paragraph in the built-in copy (a table showed as one
// run-together line). They are put back from content/legacy/html-blocks.json, drawn from an allowed tree only, never raw HTML.

const snap: Record<string, string[]> = JSON.parse(readFileSync("content/legacy/html-blocks.json", "utf8"));
const tags = (nodes: HtmlNode[]): string[] => nodes.flatMap((n) => (n.t === "el" ? [n.tag, ...tags(n.children)] : n.t === "buttons" ? ["buttons"] : []));

test("only table, list, link and emphasis parts survive; classes, styles, scripts and unsafe links never do", () => {
  const t = parseHtmlBlock('<div class="x" style="color:red"><table class="wp"><thead><tr><th onclick="x()">A &amp; B</th></tr></thead><tbody><tr><td><strong>1</strong> <em>2</em><span>3</span></td></tr></tbody></table><script>alert(1)</script><style>p{}</style><iframe src="https://evil.example"></iframe></div>');
  const s = JSON.stringify(t);
  assert.deepEqual(tags(t), ["table", "thead", "tr", "th", "tbody", "tr", "td", "strong", "em"]);
  assert.ok(!/onclick|class|style|alert|evil|script|iframe|span/.test(s), s);
  assert.match(s, /"A & B"/, "entities decoded, words kept");
  assert.deepEqual(tags(parseHtmlBlock('<a href="javascript:alert(1)">x</a><a href="data:text/html,1">y</a><a href="http://other.example">z</a>')), [], "unsafe links lose the link, keep the words");
  assert.equal(cleanHref("https://alphahardscapes.com/masonry/"), "/masonry/", "same-site links become relative");
  assert.equal(cleanHref("https://www.alphahardscapes.com/x/?a=1"), "/x/?a=1");
  assert.equal(cleanHref("https://example.org/a"), "https://example.org/a");
  assert.equal(cleanHref("tel:+14752276896"), "tel:+14752276896");
  assert.equal(cleanHref("javascript:alert(1)"), null);
  const b = parseHtmlBlock('<div class="wp-block-buttons"><div class="wp-block-button"><a class="wp-block-button__link" href="https://alphahardscapes.com/#elementor-action%3Aaction%3Dpopup">Get a quote</a></div></div>');
  assert.equal(b.length, 1); assert.equal(b[0].t, "buttons");
});

test("every HTML block in the snapshot is put back on its page, with its tags: tables, lists and buttons", () => {
  let tables = 0, lists = 0, buttons = 0;
  for (const [path, blocks] of Object.entries(snap)) {
    const page = fallbackPages.find((p) => p.path === path);
    assert.ok(page, `${path} has a built-in page`);
    const r = restoreHtmlBlocks(page, blocks);
    assert.deepEqual(r.missing.map((h) => h.slice(0, 40)), [], `${path}: every block found its place`);
    const placed = r.page.sections.flatMap((s) => s.atoms).flatMap((a) => (a._type === "rt" ? (a.body as unknown as { _type: string; html?: string }[]) : [])).filter((b) => b._type === "htmlBlock");
    assert.ok(placed.length >= blocks.length, path);
    for (const b of placed) {
      const t = tags(parseHtmlBlock(b.html!));
      if (/^\s*<table/i.test(b.html!)) { tables++; assert.ok(t.includes("table") && t.includes("td") && t.includes("th"), `${path}: a real table`); }
      else if (/^\s*<ul/i.test(b.html!)) { lists++; assert.ok(t.includes("ul") && t.includes("li"), `${path}: a real list`); }
      else { buttons++; assert.ok(t.includes("buttons"), `${path}: buttons`); }
    }
    // and none of the blocks' words are left behind as a flattened paragraph
    const flat = r.page.sections.flatMap((s) => s.atoms).flatMap((a) => (a._type === "rt" ? (a.body as unknown as { _type: string; children?: { text?: string }[] }[]) : []))
      .filter((b) => b._type === "block").map((b) => (b.children || []).map((c) => (c.text || "").trim()).filter(Boolean).join("|"));
    for (const h of blocks.filter((x) => /^\s*<table/i.test(x))) assert.ok(!flat.includes(blockTexts(h).join("|")), `${path}: no table left flat`);
  }
  assert.ok(tables >= 10 && lists >= 5 && buttons >= 10, JSON.stringify({ tables, lists, buttons }));
});

test("a page without blocks, or blocks whose words aren't there, is left exactly as it is", () => {
  const page = fallbackPages.find((p) => p.path === "/masonry/")!;
  assert.equal(restoreHtmlBlocks(page, []).page, page);
  const r = restoreHtmlBlocks(page, ["<table><tr><td>Words that are not on this page</td></tr></table>"]);
  assert.equal(JSON.stringify(r.page), JSON.stringify(page));
  assert.equal(r.missing.length, 1);
});
