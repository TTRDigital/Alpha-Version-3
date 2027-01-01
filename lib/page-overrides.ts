/**
 * Page overrides (TTR-6281, Jan 1): a page whose content is built into the code (home, the service pages) gets the words Kia approved without a code change.
 * The page's photoSwaps document (sanity/schemas/documents.ts) may also keep:
 *   - h1: the page's main heading, shown in place of the built-in H1 (only when the page has one; the page keeps exactly one H1);
 *   - addedSections: [{ _key, heading, paragraphs[], after? }]: a new section in the site's own section style (a level-2 heading and its paragraphs), placed
 *     after the section whose heading is `after`, else after the last section of body text.
 * TTR OS writes them for changes Kia approved (the page updater); an empty document changes nothing. The metadata and every JSON-LD block keep the built-in
 * copy: renderPath applies this to the body it shows only, like the text swaps. First sentences change through the text swaps (lib/text-swaps.ts).
 * Pure (no imports at run time) so the tests can load it directly.
 */
import type { Atom, HeadingAtom, Page, Section } from "./types";

export type AddedSection = { _key: string; heading: string; paragraphs: string[]; after?: string | null };
export type PageOverrides = { h1?: string | null; addedSections?: AddedSection[] | null };

const MAX = { h1: 300, heading: 300, paragraph: 4000, paragraphs: 12, sections: 12 };
const clean = (t: unknown, max: number): string | null => {
  if (typeof t !== "string") return null;
  const s = t.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  return s && s.length <= max ? s : null;
};
const key = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const isH1 = (a: Atom): a is HeadingAtom => a._type === "hdg" && a.level === 1;

/** Pure: one added section as the site's own section (a level-2 heading and a block of paragraphs), or null when it isn't a usable one. */
export function sectionOf(s: AddedSection): Section | null {
  const k = typeof s?._key === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(s._key) ? s._key : null;
  const heading = clean(s?.heading, MAX.heading);
  const paras = (Array.isArray(s?.paragraphs) ? s.paragraphs : []).map((p) => clean(p, MAX.paragraph)).filter((p): p is string => !!p).slice(0, MAX.paragraphs);
  if (!k || !heading || !paras.length) return null;
  return { _key: `added-${k}`, atoms: [
    { _type: "hdg", _key: `added-${k}-h`, level: 2, text: heading },
    { _type: "rt", _key: `added-${k}-t`, body: paras.map((text, i) => ({ _type: "block", _key: `added-${k}-p${i}`, style: "normal", markDefs: [], children: [{ _type: "span", _key: `added-${k}-s${i}`, text, marks: [] }] })) as never },
  ] };
}

/** Pure: the page with its overrides. Nothing set: the same page, untouched. */
export function applyPageOverrides(page: Page, o: PageOverrides | null | undefined): Page {
  if (!o) return page;
  let sections = page.sections;
  const h1 = clean(o.h1, MAX.h1);
  if (h1 && sections.some((s) => s.atoms.some(isH1))) {
    let done = false;   // the first H1 only: the page keeps exactly one
    sections = sections.map((s) => (done || !s.atoms.some(isH1) ? s : { ...s, atoms: s.atoms.map((a) => (!done && isH1(a) ? ((done = true), { ...a, text: h1 }) : a)) }));
  }
  const added = (Array.isArray(o.addedSections) ? o.addedSections : []).slice(0, MAX.sections);
  for (const a of added) {
    const sec = sectionOf(a); if (!sec || sections.some((s) => s._key === sec._key)) continue;
    const after = clean(a.after, MAX.heading);
    let at = after ? sections.findIndex((s) => s.atoms.some((x) => x._type === "hdg" && key(x.text) === key(after))) : -1;
    if (at < 0) for (let i = sections.length - 1; i >= 0; i--) if (sections[i].atoms.some((x) => x._type === "rt")) { at = i; break; }
    sections = at < 0 ? [...sections, sec] : [...sections.slice(0, at + 1), sec, ...sections.slice(at + 1)];
  }
  return sections === page.sections ? page : { ...page, sections };
}
