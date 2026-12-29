/**
 * Pages the TTR OS content engine writes (Sanity type "contentPage", sanity/schemas/contentPage.ts) are flat:
 * H1, opening words, banner photo, sections (heading, text, bullets, photo, cards), questions and a closing call
 * to action. This turns one into the site's own page shape, so it renders through the same PageView as the
 * hand-built service pages: photo banner with the H1, quote button and phone link, the opening words, each section in the
 * layout its content calls for (cards, story, split), recent projects and reviews, questions, closing call to action.
 * Pure (no imports at run time) so the tests can load it directly.
 */
import type { Atom, Img, Page, RichText, Section, Seo } from "./types";

type Photo = Img | null | undefined;

export type ContentPageDoc = {
  _id: string;
  title?: string | null;
  path?: string | null;
  h1?: string | null;
  intro?: RichText | null;
  heroImage?: Photo;
  sections?: { _key?: string; heading?: string | null; body?: RichText | null; bullets?: (string | null)[] | null; image?: Photo; cards?: { _key?: string; title?: string | null; text?: string | null; href?: string | null; image?: Photo }[] | null }[] | null;
  faqs?: { _key?: string; question?: string | null; answer?: RichText | null }[] | null;
  cta?: { heading?: string | null; text?: string | null; buttonLabel?: string | null } | null;
  seo?: { [K in keyof Seo]?: Seo[K] | null } | null;
};

/** The quote button the page uses (the site's header button: its label and form). */
export type QuoteCta = { label: string; formKey?: string };

const DEFAULT_CTA_HEADING = "Ready to Start Your Project?";

const para = (key: string, text: string): RichText =>
  [{ _type: "block", _key: key, style: "normal", markDefs: [], children: [{ _type: "span", _key: `${key}s`, text, marks: [] }] }] as unknown as RichText;

const hasText = (body: RichText | null | undefined): body is RichText =>
  Array.isArray(body) && body.some((b) => (b as { children?: { text?: string }[] }).children?.some((c) => (c.text || "").trim()));

const realPhoto = (p: Photo): Img | null => (p && typeof p.src === "string" && p.src ? { ...p, alt: p.alt || "" } : null);

/** A usable engine page has an address, a main heading and some words. */
export function isRenderable(doc: ContentPageDoc | null | undefined): doc is ContentPageDoc & { path: string; h1: string } {
  if (!doc?.path || !/^\/([a-z0-9-]+\/)+$/.test(doc.path) || !doc.h1?.trim()) return false;
  return hasText(doc.intro) || (doc.sections || []).some((s) => s?.heading?.trim() && (hasText(s.body) || (s.cards || []).length > 0));
}

type SectionDoc = NonNullable<ContentPageDoc["sections"]>[number];

/** Engine sections (heading, text, bullets, photo, cards) → site sections. Sections without a heading are left out. */
export function mapSections(list: SectionDoc[] | null | undefined, prefix = ""): Section[] {
  const out: Section[] = [];
  (list || []).forEach((s, i) => {
    if (!s?.heading?.trim()) return;
    const k = `${prefix}${s._key || `s${i}`}`;
    const atoms: Atom[] = [{ _type: "hdg", _key: `${k}-h`, level: 2, text: s.heading.trim() }];
    if (hasText(s.body)) atoms.push({ _type: "rt", _key: `${k}-t`, body: s.body });
    const bullets = (s.bullets || []).map((b) => (b || "").trim()).filter(Boolean);
    if (bullets.length) atoms.push({ _type: "list", _key: `${k}-l`, items: bullets.map((b, j) => ({ _key: `${k}-l${j}`, body: para(`${k}-l${j}b`, b) })) });
    const photo = realPhoto(s.image);
    if (photo) atoms.push({ _type: "img", _key: `${k}-i`, image: photo });
    (s.cards || []).forEach((c, j) => {
      if (!c?.title?.trim()) return;
      atoms.push({ _type: "box", _key: `${prefix}${c._key || `${k}-c${j}`}`, title: c.title.trim(), text: c.text?.trim() || undefined, href: c.href?.trim() || undefined, image: realPhoto(c.image) });
    });
    if (atoms.length > 1) out.push({ _key: k, atoms });
  });
  return out;
}

/** An addition to a built-in page (Sanity type "pageAddition", sanity/schemas/pageAddition.ts). */
export type PageAdditionDoc = {
  _id: string;
  path?: string | null;
  h1?: string | null;
  /** Replaces the opening words under the banner (whole text). */
  intro?: RichText | null;
  /** In the page's opening words, the exact text `from` becomes `to`. Not found: nothing changes (a stale draft never garbles the page). */
  firstSentence?: { from?: string | null; to?: string | null } | null;
  /** A new sentence shown in front of the page's opening words, which stay. */
  leadSentence?: string | null;
  sections?: SectionDoc[] | null;
};

/** Does this addition change anything? */
export function hasAddition(doc: PageAdditionDoc | null | undefined): doc is PageAdditionDoc {
  return Boolean(doc && (doc.h1?.trim() || hasText(doc.intro) || doc.leadSentence?.trim() || (doc.firstSentence?.from?.trim() && doc.firstSentence.to?.trim()) || mapSections(doc.sections).length));
}

/**
 * How the opening words are compared (TTR-5656, as on Ideal, TTR-5654). TTR OS reads the sentence off the live page, so it arrives
 * with the page's entities decoded, its spaces collapsed and its quotes as the page printed them, while the stored words may differ in
 * those ways only. Both sides are compared as: entities decoded, any run of spaces (non-breaking ones too) as one space, curly quotes
 * and apostrophes straight, and nothing else changed. Letters, words and punctuation must still match exactly, so only that one
 * sentence is replaced.
 */
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", rsquo: "\u2019", lsquo: "\u2018", rdquo: "\u201D", ldquo: "\u201C", ndash: "\u2013", mdash: "\u2014", hellip: "\u2026" };
function decodeEntity(e: string): string | null {
  if (e[1] === "#") {
    const n = /^&#x/i.test(e) ? parseInt(e.slice(3, -1), 16) : parseInt(e.slice(2, -1), 10);
    return Number.isFinite(n) && n > 0 ? String.fromCodePoint(n) : null;
  }
  return ENTITIES[e.slice(1, -1)] ?? null;
}
const QUOTES: Record<string, string> = { "\u2018": "'", "\u2019": "'", "\u201A": "'", "\u2032": "'", "\u201C": '"', "\u201D": '"', "\u201E": '"', "\u2033": '"' };
function looseChar(ch: string): string {
  if (/\s/.test(ch) || ch === "\u00a0") return " ";
  return QUOTES[ch] ?? ch;
}
/** The loose form of some text, each loose character mapped to where it starts and ends in the original. */
function looseMap(text: string): { s: string; start: number[]; end: number[] } {
  let s = "";
  const start: number[] = [];
  const end: number[] = [];
  for (const m of text.matchAll(/&#?[a-zA-Z0-9]+;|[\s\S]/gu)) {
    const raw = m[0];
    const c = looseChar(raw.length > 1 && raw.startsWith("&") ? (decodeEntity(raw) ?? raw) : raw);
    if (c === " " && s.endsWith(" ")) { end[end.length - 1] = m.index! + raw.length; continue; }
    s += c;
    start.push(m.index!);
    end.push(m.index! + raw.length);
  }
  return { s, start, end };
}
/** Pure: where `from` is in `text`, compared loosely (above), as offsets in the original text. Null when it isn't there. */
export function findLoose(text: string, from: string): { at: number; end: number } | null {
  const want = looseMap(from).s.trim();
  if (!want) return null;
  const m = looseMap(text);
  const i = m.s.indexOf(want);
  if (i < 0) return null;
  return { at: m.start[i], end: m.end[i + want.length - 1] };
}

/**
 * Replaces the first `from` in a paragraph's text, also when it crosses bold or link spans. Inside one span: replaced
 * in place, keeping that span's marks. Across spans: the text before and after keeps its marks and the new words go
 * between them as plain text. Returns null when `from` is not in the paragraph.
 */
export function replaceAcrossSpans<S extends { _type: string; _key?: string; text?: string; marks?: string[] }>(kids: S[], from: string, to: string): S[] | null {
  const texts = kids.map((c) => (typeof c.text === "string" ? c.text : ""));
  const hit = findLoose(texts.join(""), from);
  if (!hit) return null;
  const { at, end } = hit;
  const starts: number[] = [];
  texts.reduce((n, t) => (starts.push(n), n + t.length), 0);
  const si = starts.findIndex((st, k) => at >= st && at < st + texts[k].length);
  const ei = starts.findIndex((st, k) => end > st && end <= st + texts[k].length);
  if (si < 0 || ei < 0) return null;
  if (si === ei) return kids.map((c, k) => (k === si ? { ...c, text: texts[k].slice(0, at - starts[k]) + to + texts[k].slice(end - starts[k]) } : c));
  const before = texts[si].slice(0, at - starts[si]);
  const after = texts[ei].slice(end - starts[ei]);
  const out: S[] = [...kids.slice(0, si)];
  if (before) out.push({ ...kids[si], text: before });
  out.push({ _type: "span", _key: `${kids[si]._key || "s"}-new`, text: to, marks: [] } as unknown as S);
  if (after) out.push({ ...kids[ei], text: after });
  return [...out, ...kids.slice(ei + 1)];
}

/** Index where the page's closing questions and call to action start (additions go before them). */
function closingStart(sections: Section[]): number {
  let i = sections.length;
  const isFaq = (s: Section) => s.atoms.some((a) => a._type === "faq");
  const isCta = (s: Section) => s.atoms.some((a) => a._type === "btn") && s.atoms.length <= 5 && s.atoms.every((a) => ["hdg", "rt", "btn"].includes(a._type));
  while (i > 0 && (isFaq(sections[i - 1]) || (i === sections.length && isCta(sections[i - 1])))) i--;
  return i;
}

/**
 * Built-in page + its addition: the H1 text and the opening words under the banner replaced when given (or one
 * sentence in them changed, or a sentence put in front of them), the new
 * sections placed before the page's closing questions and call to action. Everything else stays as it is.
 */
export function applyAddition(page: Page, add: PageAdditionDoc): Page {
  let sections = page.sections.map((s) => ({ ...s, atoms: [...s.atoms] }));
  const heroIdx = sections.findIndex((s) => s.atoms.some((a) => a._type === "hdg" && a.level === 1));
  const h1 = add.h1?.trim();
  if (h1 && heroIdx >= 0) sections[heroIdx].atoms = sections[heroIdx].atoms.map((a) => (a._type === "hdg" && a.level === 1 ? { ...a, text: h1 } : a));
  if (hasText(add.intro) && heroIdx >= 0) {
    const hero = sections[heroIdx];
    const first = hero.atoms.findIndex((a) => a._type === "rt");
    const intro: Atom = { _type: "rt", _key: "addition-intro", body: add.intro };
    if (first >= 0) hero.atoms = [...hero.atoms.slice(0, first), intro, ...hero.atoms.slice(first).filter((a) => a._type !== "rt")];
    else {
      const at = hero.atoms.findIndex((a) => a._type === "hdg" && a.level === 1) + 1;
      hero.atoms = [...hero.atoms.slice(0, at), intro, ...hero.atoms.slice(at)];
    }
  }
  // The page's opening words: its first text block after the H1 (in the banner section or the one after it)
  const from = add.firstSentence?.from?.trim();
  const to = add.firstSentence?.to?.trim();
  const lead = add.leadSentence?.trim();
  if (!hasText(add.intro) && ((from && to) || lead)) {
    type Span = { _type: string; _key?: string; text?: string; marks?: string[] };
    type Block = { _type: string; _key?: string; children?: Span[] };
    const start = Math.max(heroIdx, 0);
    for (let si = start; si < sections.length; si++) {
      const ai = sections[si].atoms.findIndex((a) => a._type === "rt" && hasText(a.body));
      if (ai < 0) continue;
      const atom = sections[si].atoms[ai];
      if (atom._type !== "rt") break;
      let body = atom.body as unknown as Block[];
      // The opening words start at the first paragraph with words: not a heading or list item, past a post's italic
      // byline ("By Sebastian Ullrich… Updated…")
      const byline = (b: Block) => (b.children || []).every((c) => !(c.text || "").trim() || (c.marks || []).includes("em")) && /^\s*By\s/.test((b.children || []).map((c) => c.text || "").join(""));
      const para = (b: Block & { style?: string; listItem?: string }) => b._type === "block" && (!b.style || b.style === "normal") && !b.listItem;
      const bi = body.findIndex((b) => para(b) && b.children?.some((c) => (c.text || "").trim()) && !byline(b));
      if (from && to && bi >= 0) {
        let done = false;
        body = body.map((b, i) => {
          if (done || i < bi || !b.children) return b;
          const kids = replaceAcrossSpans(b.children, from, to);
          if (!kids) return b;
          done = true;
          return { ...b, children: kids };
        });
      }
      if (lead) {
        if (bi >= 0) body = body.map((b, i) => (i === bi ? { ...b, children: [{ _type: "span", _key: "addition-lead", text: `${lead} `, marks: [] }, ...(b.children || [])] } : b));
      }
      sections[si].atoms[ai] = { ...atom, body: body as unknown as RichText };
      break;
    }
  }
  const extra = mapSections(add.sections, "add-");
  // A blog post is one text (its H2s inside it) under its title: the new H1 is the title, the new sections join the text
  if (page.kind === "post" && heroIdx < 0) {
    const out = { ...page, sections, title: h1 || page.title };
    if (!extra.length) return out;
    const blocks = extra.flatMap((sec) => sec.atoms.flatMap((a): unknown[] => {
      if (a._type === "hdg") return [{ _type: "block", _key: `${a._key}b`, style: "h2", markDefs: [], children: [{ _type: "span", _key: `${a._key}s`, text: a.text, marks: [] }] }];
      if (a._type === "rt") return a.body as unknown[];
      if (a._type === "list") return a.items.flatMap((it) => (it.body as unknown as Record<string, unknown>[]).map((b) => ({ ...b, listItem: "bullet", level: 1 })));
      return [];
    }));
    const last = out.sections.length - 1;
    const rtAt = last >= 0 ? out.sections[last].atoms.map((a) => a._type).lastIndexOf("rt") : -1;
    if (rtAt < 0) return { ...out, sections: [...out.sections, { _key: "add-post", atoms: [{ _type: "rt", _key: "add-post-t", body: blocks as unknown as RichText }] }] };
    const atoms = [...out.sections[last].atoms];
    const rt = atoms[rtAt];
    if (rt._type === "rt") {
      // Before the post's closing call to action (its last H2 when that part is a few lines asking for a quote or call)…
      const body = rt.body as unknown as { style?: string; listItem?: string; children?: { text?: string }[] }[];
      const lastH2 = body.map((b) => b.style).lastIndexOf("h2");
      const tail = lastH2 >= 0 ? body.slice(lastH2 + 1) : [];
      const tailText = tail.flatMap((b) => b.children || []).map((c) => c.text || "").join(" ");
      const closing = lastH2 > 0 && tail.length <= 3 && !tail.some((b) => b.listItem) && /quote|call|contact|estimate/i.test(tailText);
      // …and before its questions section ("Frequently Asked Questions", "FAQs", "Common questions …"), as on pages
      const faqAt = body.map((b, i) => (/^h[23]$/.test(b.style || "") && /^\s*(frequently asked questions|faqs?\b|common questions)/i.test((b.children || []).map((c) => c.text || "").join("")) ? i : -1)).filter((i) => i > 0).pop();
      const at = faqAt ?? (closing ? lastH2 : body.length);
      atoms[rtAt] = { ...rt, body: [...body.slice(0, at), ...blocks, ...body.slice(at)] as unknown as RichText };
    }
    return { ...out, sections: out.sections.map((s, i) => (i === last ? { ...s, atoms } : s)) };
  }
  if (extra.length) {
    const at = Math.max(closingStart(sections), heroIdx + 1);
    sections = [...sections.slice(0, at), ...extra, ...sections.slice(at)];
  }
  return { ...page, sections };
}

/** Engine page → site page. `quote` is the site's quote button; `hero` fills in when the engine sent no banner photo. */
export function contentPageToPage(doc: ContentPageDoc & { path: string; h1: string }, quote: QuoteCta, hero?: Img | null): Page {
  const btn = (key: string, label?: string | null): Atom => ({ _type: "btn", _key: key, label: label?.trim() || quote.label, formKey: quote.formKey });
  const sections: Section[] = [];

  // Banner: the H1 (the opening words show right under it). No button of its own, so the banner gets the site's
  // quote button and the phone link, as the service pages do.
  const top: Atom[] = [{ _type: "hdg", _key: "h1", level: 1, text: doc.h1.trim() }];
  if (hasText(doc.intro)) top.push({ _type: "rt", _key: "intro", body: doc.intro });
  sections.push({ _key: "hero", atoms: top });

  sections.push(...mapSections(doc.sections));

  const faqs = (doc.faqs || []).filter((f) => f?.question?.trim());
  if (faqs.length) {
    sections.push({
      _key: "faq",
      atoms: [
        { _type: "hdg", _key: "faq-h", level: 2, text: "Frequently Asked Questions" },
        { _type: "faq", _key: "faq-q", items: faqs.map((f, j) => ({ _key: f._key || `q${j}`, question: f.question!.trim(), answer: hasText(f.answer) ? f.answer : ([] as unknown as RichText) })) },
      ],
    });
  }

  // Closing call to action (always last, so the page ends on the quote button)
  const cta: Atom[] = [{ _type: "hdg", _key: "cta-h", level: 2, text: doc.cta?.heading?.trim() || DEFAULT_CTA_HEADING }];
  if (doc.cta?.text?.trim()) cta.push({ _type: "rt", _key: "cta-t", body: para("cta-tb", doc.cta.text.trim()) });
  cta.push(btn("cta-b", doc.cta?.buttonLabel));
  sections.push({ _key: "cta", atoms: cta });

  const seo = doc.seo || {};
  return {
    _id: doc._id,
    kind: "page",
    title: doc.title?.trim() || doc.h1.trim(),
    path: doc.path,
    heroImage: realPhoto(doc.heroImage) || hero || null,
    sections,
    seo: Object.fromEntries(Object.entries(seo).filter(([, v]) => v !== null && v !== undefined && v !== "")) as Seo,
  };
}
