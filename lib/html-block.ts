/**
 * The old WordPress pages' HTML blocks (TTR-6111): comparison tables, lists of links and "Get a quote" buttons. The built-in copy of those pages
 * (content/legacy/site.data.ts) flattened each one into a single paragraph, so a table showed as one run-together line. Sanity still has the real
 * HTML in each page's old `content` tree; content/legacy/html-blocks.json is a snapshot of it (scripts/html-blocks/snapshot.mjs).
 *
 * restoreHtmlBlocks puts each block back where its flattened copy sits (the same words, in the same order), as an `htmlBlock` item in the text.
 * parseHtmlBlock turns its HTML into a small tree of allowed parts only: table, thead, tbody, tr, th, td, ul, ol, li, a, strong, em, p and br.
 * Every other tag is dropped and its words kept; every class, style and attribute is dropped apart from a link's address, which must be
 * same-site (made relative), https, tel or mailto. A WordPress button group becomes a "buttons" part the site draws in its own button style;
 * the old popup link opens the site's quote form. Words are never changed. Nothing here is inserted as raw HTML: components/blocks/HtmlBlock.tsx
 * draws the tree as React elements.
 * Pure (no imports at run time) so the tests can load it.
 */
import type { Page, RichText } from "./types";

export type HtmlNode =
  | { t: "text"; text: string }
  | { t: "el"; tag: Tag; href?: string; children: HtmlNode[] }
  | { t: "buttons"; items: { label: string; href: string | null }[] };
const TAGS = ["table", "thead", "tbody", "tr", "th", "td", "ul", "ol", "li", "a", "strong", "em", "p", "br"] as const;
export type Tag = (typeof TAGS)[number];
const RENAME: Record<string, Tag> = { b: "strong", i: "em" };
const VOID = new Set(["br", "img", "hr", "input", "meta", "link", "source", "wbr"]);
const DROP = new Set(["script", "style", "iframe", "object", "embed", "noscript", "template", "svg", "form"]);

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", rsquo: "\u2019", lsquo: "\u2018", rdquo: "\u201D", ldquo: "\u201C", ndash: "\u2013", mdash: "\u2014", hellip: "\u2026" };
export function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") { const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m; }
    return ENT[e.toLowerCase()] ?? m;
  });
}

/** Pure: a link's address as the site may use it, or null. Same-site links become relative; only https, tel and mailto otherwise. */
export function cleanHref(raw: string | undefined): string | null {
  const h = decode(String(raw ?? "")).trim();
  if (!h) return null;
  const local = h.replace(/^https?:\/\/(www\.)?alphahardscapes\.com/i, "");
  if (local !== h || local.startsWith("/")) return local.startsWith("/") ? local : `/${local}`;
  if (/^(https:\/\/[^\s"'<>]+|tel:\+?[0-9-]+|mailto:[^\s"'<>@]+@[^\s"'<>]+)$/i.test(h)) return h;
  return null;
}
/** The old WordPress popup link (Elementor's quote popup): the site's quote form instead. */
export const isPopupLink = (h: string | null) => !!h && /elementor-action|popup/i.test(h);

type Raw = { tag: string; attrs: Record<string, string>; children: (Raw | string)[] };
/** A small, strict HTML reader for these blocks: tags, attributes and text. Anything it doesn't understand stays text. */
function read(html: string): Raw {
  const root: Raw = { tag: "#root", attrs: {}, children: [] };
  const stack: Raw[] = [root];
  const re = /<!--[\s\S]*?-->|<\/([a-zA-Z][a-zA-Z0-9-]*)\s*>|<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*(\/?)>|([^<]+|<)/g;
  for (const m of html.matchAll(re)) {
    const top = stack[stack.length - 1];
    if (m[0].startsWith("<!--")) continue;
    if (m[1]) { const tag = m[1].toLowerCase(); const at = stack.map((s) => s.tag).lastIndexOf(tag); if (at > 0) stack.length = at; continue; }
    if (m[2]) {
      const tag = m[2].toLowerCase(), attrs: Record<string, string> = {};
      for (const a of (m[3] || "").matchAll(/([^\s"'>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? "";
      const el: Raw = { tag, attrs, children: [] };
      top.children.push(el);
      if (!m[4] && !VOID.has(tag)) stack.push(el);
      continue;
    }
    top.children.push(m[5]);
  }
  return root;
}
const wordsOf = (r: Raw | string): string => (typeof r === "string" ? decode(r) : DROP.has(r.tag) ? "" : r.children.map(wordsOf).join(""));
const squeeze = (s: string) => s.replace(/[\s\u00a0]+/g, " ").trim();

function clean(r: Raw | string): HtmlNode[] {
  if (typeof r === "string") { const text = decode(r); return text ? [{ t: "text", text }] : []; }
  if (DROP.has(r.tag)) return [];
  const cls = r.attrs.class || "";
  if (r.tag === "div" && /\bwp-block-buttons\b/.test(cls)) {
    const items: { label: string; href: string | null }[] = [];
    const find = (x: Raw | string) => { if (typeof x === "string") return; if (x.tag === "a") { const label = squeeze(wordsOf(x)); if (label) items.push({ label, href: cleanHref(x.attrs.href) }); return; } x.children.forEach(find); };
    find(r);
    return items.length ? [{ t: "buttons", items }] : [];
  }
  const kids = r.children.flatMap(clean);
  const tag = (RENAME[r.tag] ?? r.tag) as Tag;
  if (!(TAGS as readonly string[]).includes(tag)) return kids;   // div, span, font...: the words stay, the tag goes
  if (tag === "a") { const href = cleanHref(r.attrs.href); return href ? [{ t: "el", tag, href, children: kids }] : kids; }
  return [{ t: "el", tag, children: tag === "br" ? [] : kids }];
}

/** Pure: an HTML block as the allowed tree (above). */
export function parseHtmlBlock(html: string): HtmlNode[] {
  return read(String(html ?? "").slice(0, 50_000)).children.flatMap(clean);
}

/** Pure: the words of an HTML block, one entry per run of text, as the flattened copy keeps them (one span per run). */
export function blockTexts(html: string): string[] {
  return String(html ?? "").split(/<[^>]+>/).map((t) => squeeze(decode(t))).filter(Boolean);
}

type Span = { _type: string; text?: string };
type Block = { _type: string; _key?: string; style?: string; listItem?: string; children?: Span[] };
const spanTexts = (b: Block) => (b.children || []).map((c) => squeeze(c.text || "")).filter(Boolean);
const same = (a: string[], b: string[]) => a.length > 0 && a.length === b.length && a.every((x, i) => x === b[i]);
export type HtmlBlockItem = { _type: "htmlBlock"; _key: string; html: string };

/**
 * Pure: the page with each HTML block back where its flattened copy is. A table or a button group matches one paragraph whose runs of words are
 * the block's, in order; a list matches a run of list lines whose words, read in order, are the block's. `missing` lists the blocks with no such
 * place (the check in tests/html-block.test.ts fails on any).
 */
export function restoreHtmlBlocks(page: Page, blocks: string[]): { page: Page; missing: string[] } {
  if (!blocks?.length) return { page, missing: [] };
  const found = new Set<number>();
  const want = blocks.map(blockTexts);
  const sections = page.sections.map((s) => ({ ...s, atoms: s.atoms.map((a) => {
    if (a._type !== "rt") return a;
    const body = a.body as unknown as Block[];
    const out: (Block | HtmlBlockItem)[] = [];
    for (let i = 0; i < body.length; i++) {
      const b = body[i];
      // one paragraph that is the whole block (a table or buttons)
      // (a block not placed yet comes first, so two buttons with the same words each find their own paragraph)
      const fits = (n: number) => !/^\s*<(ul|ol)\b/i.test(blocks[n]) && same(spanTexts(b), want[n]);
      const one = b._type === "block" && !b.listItem ? (want.findIndex((_, n) => !found.has(n) && fits(n)) + 1 || want.findIndex((_, n) => fits(n)) + 1) - 1 : -1;
      if (one >= 0) { found.add(one); out.push({ _type: "htmlBlock", _key: `${b._key || i}-html`, html: blocks[one] }); continue; }
      // a run of list lines that is the whole block (a list, nested ones flattened)
      if (b._type === "block" && b.listItem) {
        let hit = -1, end = i;
        want.forEach((w, n) => {
          if (hit >= 0 || !/^\s*<(ul|ol)\b/i.test(blocks[n])) return;
          const got: string[] = [];
          for (let j = i; j < body.length && body[j]._type === "block" && body[j].listItem; j++) { got.push(...spanTexts(body[j])); if (got.length >= w.length) { if (same(got, w)) { hit = n; end = j; } break; } }
        });
        if (hit >= 0) { found.add(hit); want.forEach((_, n) => { if (blocks[n] === blocks[hit]) found.add(n); }); out.push({ _type: "htmlBlock", _key: `${b._key || i}-html`, html: blocks[hit] }); i = end; continue; }
      }
      out.push(b);
    }
    return { ...a, body: out as unknown as RichText };
  }) }));
  return { page: { ...page, sections }, missing: blocks.filter((_, n) => !found.has(n)) };
}
