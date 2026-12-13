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

/** Engine page → site page. `quote` is the site's quote button; `hero` fills in when the engine sent no banner photo. */
export function contentPageToPage(doc: ContentPageDoc & { path: string; h1: string }, quote: QuoteCta, hero?: Img | null): Page {
  const btn = (key: string, label?: string | null): Atom => ({ _type: "btn", _key: key, label: label?.trim() || quote.label, formKey: quote.formKey });
  const sections: Section[] = [];

  // Banner: the H1 (the opening words show right under it). No button of its own, so the banner gets the site's
  // quote button and the phone link, as the service pages do.
  const top: Atom[] = [{ _type: "hdg", _key: "h1", level: 1, text: doc.h1.trim() }];
  if (hasText(doc.intro)) top.push({ _type: "rt", _key: "intro", body: doc.intro });
  sections.push({ _key: "hero", atoms: top });

  (doc.sections || []).forEach((s, i) => {
    if (!s?.heading?.trim()) return;
    const k = s._key || `s${i}`;
    const atoms: Atom[] = [{ _type: "hdg", _key: `${k}-h`, level: 2, text: s.heading.trim() }];
    if (hasText(s.body)) atoms.push({ _type: "rt", _key: `${k}-t`, body: s.body });
    const bullets = (s.bullets || []).map((b) => (b || "").trim()).filter(Boolean);
    if (bullets.length) atoms.push({ _type: "list", _key: `${k}-l`, items: bullets.map((b, j) => ({ _key: `${k}-l${j}`, body: para(`${k}-l${j}b`, b) })) });
    const photo = realPhoto(s.image);
    if (photo) atoms.push({ _type: "img", _key: `${k}-i`, image: photo });
    (s.cards || []).forEach((c, j) => {
      if (!c?.title?.trim()) return;
      atoms.push({ _type: "box", _key: c._key || `${k}-c${j}`, title: c.title.trim(), text: c.text?.trim() || undefined, href: c.href?.trim() || undefined, image: realPhoto(c.image) });
    });
    if (atoms.length > 1) sections.push({ _key: k, atoms });
  });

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
