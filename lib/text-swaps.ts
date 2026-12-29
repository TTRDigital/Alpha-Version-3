/**
 * Text swaps (TTR-6111): the client changes body words on a page whose content is built into the code (home, the service pages) from the editing bar.
 * The page's photoSwaps document (sanity/schemas/documents.ts) also keeps textSwaps: { from: one run of words exactly as the built-in copy has it,
 * text: the words shown instead }. Only body words change: paragraphs, list lines and a card's words. Never the page title, a heading (the H1
 * included), a question and its answer (they feed the FAQ structured data), a review, a button, a link's words, or any SEO field: those are left
 * out here, and renderPath applies the swaps to the body it shows only, so the metadata and every JSON-LD block still come from the built-in copy.
 * A run whose words aren't on the page any more changes nothing (a stale swap never garbles the page).
 * Pure (no imports at run time) so the tests and the seed can load it directly.
 */
import type { Atom, Page, RichText } from "./types";

type Span = { _type: string; _key?: string; text?: string; marks?: string[] };
type Block = { _type: string; _key?: string; style?: string; listItem?: string; children?: Span[]; markDefs?: { _key: string; _type?: string }[] };

export const TEXT_MAX = 4000;
/** A run is swappable when it has at least this many words: shorter ones ("and", "Call") are too easily the same words somewhere else. */
const MIN_WORDS = 3;

/** Pure: may this run of words be swapped? Words a visitor reads, not an email address, not too short or too long. */
export function swappableText(t: unknown): t is string {
  if (typeof t !== "string" || t.length > TEXT_MAX || /@/.test(t)) return false;
  return t.trim().split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length >= MIN_WORDS;
}

/** Pure: the words shown instead, cleaned (one line of plain words, no control characters), or null when there are none. */
export function cleanSwapText(t: unknown): string | null {
  if (typeof t !== "string") return null;
  const s = t.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  return s && s.length <= TEXT_MAX ? s : null;
}

const isBodyBlock = (b: Block) => b?._type === "block" && (!b.style || b.style === "normal") && Array.isArray(b.children);
/** A span inside a link (a mark that names one of the block's link definitions) keeps its words: they are the link's. */
const inLink = (b: Block, s: Span) => (s.marks || []).some((m) => (b.markDefs || []).some((d) => d._key === m));

/** Visits every swappable run of body words on the page. `edit` may return new words for a run (or undefined to keep it). */
function mapBody(page: Page, edit: (text: string) => string | undefined): Page {
  const blocks = (body: RichText): RichText => (body as unknown as Block[]).map((b) => {
    if (!isBodyBlock(b)) return b;
    let changed = false;
    const children = b.children!.map((s) => {
      if (s?._type !== "span" || !swappableText(s.text) || inLink(b, s)) return s;
      const next = edit(s.text!);
      if (next === undefined || next === s.text) return s;
      changed = true;
      return { ...s, text: next };
    });
    return changed ? { ...b, children } : b;
  }) as unknown as RichText;
  const atom = (a: Atom): Atom => {
    if (a._type === "rt") return { ...a, body: blocks(a.body) };
    if (a._type === "list") return { ...a, items: a.items.map((it) => (it.href ? it : { ...it, body: blocks(it.body) })) };
    if (a._type === "box" && !a.href) {
      const text = swappableText(a.text) ? edit(a.text) ?? a.text : a.text;
      return { ...a, text, body: a.body ? blocks(a.body) : a.body };
    }
    return a;   // headings, questions, reviews, buttons, photos, forms: never swapped
  };
  return { ...page, sections: page.sections.map((s) => ({ ...s, atoms: s.atoms.map(atom) })) };
}

/** Pure: every swappable run of body words on the page, once each, in page order (the seed writes one textSwap per run). */
export function bodyRuns(page: Page): string[] {
  const seen = new Set<string>();
  mapBody(page, (t) => { seen.add(t); return undefined; });
  return [...seen];
}

/**
 * Pure: the page with its text swaps (`from` exactly as the built-in copy has it, to the words shown instead). The run's own spaces at
 * either end are kept, so the words beside a bold part or a link stay apart. Body words only (above).
 */
export function applyTextSwaps(page: Page, swaps: Record<string, string>): Page {
  if (!Object.keys(swaps).length) return page;
  return mapBody(page, (t) => {
    if (!Object.prototype.hasOwnProperty.call(swaps, t)) return undefined;
    const to = cleanSwapText(swaps[t]);
    // no words, or the same words (a seeded swap, spaces aside): the built-in run stays exactly as it is
    if (!to || to === cleanSwapText(t)) return undefined;
    const lead = /^\s*/.exec(t)![0], trail = /\s*$/.exec(t)![0];
    return lead + to + trail;
  });
}
