import "server-only";
import { cache } from "react";
import { sanityFetch } from "@/lib/sanity/client";
import * as q from "@/lib/sanity/queries";
import { fallbackPages, fallbackSettings, NOINDEX, noindexPages, retiredPages, withNamedExpert } from "@/content/site";
import type { Atom, BeforeAfterAtom, FormDef, Img, Page, RichText, Section, SiteSettings } from "@/lib/types";
import type { PhotoSwap } from "@/components/ui/PhotoSwaps";
import type { PageOverrides } from "@/lib/page-overrides";
import { quoteFields } from "@/lib/forms";
import { restoreHtmlBlocks } from "@/lib/html-block";
import htmlBlocksJson from "@/content/legacy/html-blocks.json";
const htmlBlocks = htmlBlocksJson as Record<string, string[]>;
import { applyAddition, contentPageToPage, hasAddition, isRenderable, type ContentPageDoc, type PageAdditionDoc } from "@/lib/content-page";
import { projectPhotosFor } from "@/lib/photos";
import type { PortableTextBlock } from "@portabletext/react";

/**
 * Content API used by every page. Each function asks Sanity first and falls back to the
 * built-in copy of the live site when Sanity is not configured, empty or unreachable,
 * so the site never shows an empty page.
 */

type Light = Pick<Page, "_id" | "kind" | "title" | "path" | "date" | "modified" | "author" | "authorSlug" | "categories" | "excerpt" | "featuredImage" | "heroImage"> & { seo: { robots?: string } };

/** Drop null values from a Sanity result so they do not hide the fallback's values. */
function stripNulls<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0))) as Partial<T>;
}

export const getSettings = cache(async (): Promise<SiteSettings> => {
  const s = await sanityFetch<SiteSettings | null>(q.SETTINGS_QUERY);
  const settings = s && s.businessName && s.phoneE164 ? { ...fallbackSettings, ...stripNulls(s) } : fallbackSettings;
  return { ...settings, email: undefined, forms: settings.forms.map(quoteFields) };
});


export const normalizePath = (p: string) => {
  const x = `/${p}/`.replace(/\/{2,}/g, "/").toLowerCase();
  return x;
};

/** Every page address: Sanity documents plus any built-in page Sanity does not have yet. */
export const getAllPages = cache(async (): Promise<Light[]> => {
  const remote = (await sanityFetch<Light[]>(q.ALL_PAGES_QUERY)) || [];
  const seen = new Set<string>();
  // One entry per address (an engine page can share an address with an older Sanity page)
  const valid = remote.filter((p) => p.title && /^\/([a-z0-9-]+\/)*$/.test(p.path || "") && !retiredPages.includes(p.path) && !seen.has(p.path) && seen.add(p.path));
  const have = new Set(valid.map((p) => p.path));
  return [...valid.map(robotsFor), ...fallbackPages.filter((p) => !have.has(p.path))];
});

export const getPage = cache(async (path: string): Promise<Page | undefined> => {
  const p = normalizePath(path);
  // A page the TTR OS content engine wrote (in a signed preview: its draft) comes first, in the new design
  const engine = await sanityFetch<ContentPageDoc | null>(q.CONTENT_PAGE_QUERY, { path: p });
  if (isRenderable(engine) && !retiredPages.includes(p)) {
    const page = contentPageToPage(engine, fallbackSettings.headerCta, projectPhotosFor(engine.h1, [], 1)[0] || projectPhotosFor("Patios", [], 1)[0]);
    return withoutEmail(robotsFor(page));
  }
  const [remote, addition] = await Promise.all([sanityFetch<Page | null>(q.PAGE_QUERY, { path: p }), sanityFetch<PageAdditionDoc | null>(q.PAGE_ADDITION_QUERY, { path: p })]);
  const own = remote?.title && remote.sections?.length ? { ...remote, seo: stripNulls(remote.seo || {}) as Page["seo"] } : fallbackPages.find((x) => x.path === p);
  // An approved TTR OS change to this page (in a signed preview: its draft), on top of the page's own copy
  // A built-in page's old WordPress tables, lists and buttons, put back where its copy flattened them (TTR-6111; lib/html-block.ts)
  const built = own && !(remote?.title && remote.sections?.length) && htmlBlocks[p] ? restoreHtmlBlocks(own, htmlBlocks[p]).page : own;
  const page = built && hasAddition(addition) ? applyAddition(built, addition) : built;
  return page && withoutEmail(robotsFor(page));
});

/** Pages kept out of search whatever the CMS says (content/site.ts noindexPages). */
function robotsFor<T extends { path: string; seo: { robots?: string } }>(p: T): T {
  // and old WordPress users' bylines go to the named expert, whatever the CMS says
  const q = withNamedExpert(p as T & { authorSlug?: string; author?: string });
  return noindexPages.includes(q.path) ? { ...q, seo: { ...q.seo, robots: NOINDEX } } : q;
}

/*
 * The business email is not shown anywhere on the site: the ways to reach Alpha are the quote
 * form and the phone number. The old pages listed the email in their contact blocks and on the
 * legal pages; those lines are left out, and a contact block that loses its email line gets the
 * quote button (the header's) unless it already has a button or form.
 */
const EMAIL = /alphahardscapes1@gmail\.com/i;
type Span = { _type: string; _key?: string; text?: string; marks?: string[] };
type Block = PortableTextBlock & { children?: Span[]; markDefs?: { _key: string; href?: string }[] };
const plain = (b: RichText) => (b as Block[]).flatMap((x) => x.children || []).map((c) => c.text || "").join("");

function scrubText(body: RichText): RichText {
  return (body as Block[]).flatMap((b) => {
    if (!b.children?.some((c) => EMAIL.test(c.text || ""))) return [b];
    const kids: Span[] = [];
    const src = b.children;
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (EMAIL.test(c.text || "")) {
        // Drop the "Email:" label before it and the line break after it
        if (kids.length && /^\s*e-?mail\s*:?\s*$/i.test(kids[kids.length - 1].text || "")) kids.pop();
        if (/^\s*$/.test(src[i + 1]?.text ?? "x")) i++;
        continue;
      }
      kids.push(c);
    }
    while (kids.length && /^\s*$/.test(kids[0].text || "")) kids.shift();
    if (!kids.length) return [];
    return [{ ...b, children: kids, markDefs: (b.markDefs || []).filter((m) => !/^mailto:/i.test(String(m.href || ""))) }];
  }) as RichText;
}

function withoutEmail(page: Page): Page {
  const cta = fallbackSettings.headerCta;
  const sections = page.sections.map((s) => {
    let lostLine = false;
    const atoms = s.atoms.flatMap((a): Atom[] => {
      if (a._type === "rt") return [{ ...a, body: scrubText(a.body) }];
      if (a._type === "list") {
        const items = a.items.filter((it) => !EMAIL.test(plain(it.body)) && !EMAIL.test(it.href || ""));
        if (items.length !== a.items.length) lostLine = true;
        return items.length ? [{ ...a, items }] : [];
      }
      if (a._type === "box") return EMAIL.test(`${a.title || ""} ${a.text || ""} ${a.href || ""} ${a.body ? plain(a.body) : ""}`) ? [] : [a];
      if (a._type === "btn") return EMAIL.test(a.href || "") ? [] : [a];
      return [a];
    });
    const hasCta = atoms.some((a) => a._type === "btn" || a._type === "form");
    if (lostLine && !hasCta && cta.formKey) atoms.push({ _type: "btn", _key: `${s._key}-quote`, label: cta.label, formKey: cta.formKey });
    return { ...s, atoms };
  });
  return { ...page, sections };
}

export async function getPosts(): Promise<Light[]> {
  return (await getAllPages()).filter((p) => p.kind === "post").sort((a, b) => (b.date || "").localeCompare(a.date || ""));
}

export function formByKey(settings: SiteSettings, key?: string): FormDef | undefined {
  if (!key) return undefined;
  return settings.forms.find((f) => f.formKey === key) || settings.forms.find((f) => f.formKey.split(":")[0] === key.split(":")[0]);
}

/** Every before-and-after pair the site's pages hold (the home page's and the service pages'), once each. */
export function beforeAfterPairs(): BeforeAfterAtom["items"] {
  const seen = new Set<string>();
  const keyOf = (it: BeforeAfterAtom["items"][number]) => (it.caption || "").trim().toLowerCase() || it.before.src;
  return fallbackPages.flatMap((p) => p.sections.flatMap((s) => s.atoms.flatMap((a) => (a._type === "ba" ? a.items : [])))).filter((it) => !seen.has(keyOf(it)) && seen.add(keyOf(it)));
}

/** The home page's client reviews section (heading, Google button and the reviews), for pages that have none of their own. */
export function homeReviewsSection(): Section | null {
  const home = fallbackPages.find((p) => p.path === "/");
  return home?.sections.find((s) => s.atoms.some((a) => a._type === "reviews")) || null;
}

/** A page's photo swaps (TTR-6111): built-in photo address to the photo shown instead, with the swap's key for the editing bar. None when Sanity has
 *  none or can't be reached, so the page shows its built-in photos as before. Drafts on a TTR OS preview (sanityFetch). */
export const getPhotoSwaps = cache(async (path: string): Promise<Record<string, PhotoSwap>> => {
  // The before and after check only (scripts/photo-swaps/check.mjs): swaps from a local file instead of Sanity. Never set on Vercel.
  const fixture = process.env.PHOTO_SWAPS_FIXTURE && !process.env.VERCEL_ENV ? await import("node:fs/promises").then((fs) => fs.readFile(process.env.PHOTO_SWAPS_FIXTURE!, "utf8")).then((t) => JSON.parse(t) as Record<string, { _key: string; from: string; image: Img | null }[]>).catch(() => null) : null;
  const rows = fixture ? fixture[normalizePath(path)] ?? [] : await sanityFetch<{ _key: string; from: string; image: Img | null }[] | null>(q.PHOTO_SWAPS_QUERY, { path: normalizePath(path) });
  const out: Record<string, PhotoSwap> = {};
  for (const r of rows || []) if (r?._key && typeof r.from === "string" && r.image?.src) out[r.from] = { key: r._key, image: r.image };
  return out;
});

/** A page's text swaps (TTR-6111; lib/text-swaps.ts): built-in words to the words shown instead. None when Sanity has none or can't be reached, so
 *  the page shows its built-in words as before. Drafts on a TTR OS preview (sanityFetch). */
export const getTextSwaps = cache(async (path: string): Promise<Record<string, string>> => {
  // The before and after check only (scripts/photo-swaps/check.mjs): swaps from a local file instead of Sanity. Never set on Vercel.
  const fixture = process.env.TEXT_SWAPS_FIXTURE && !process.env.VERCEL_ENV ? await import("node:fs/promises").then((fs) => fs.readFile(process.env.TEXT_SWAPS_FIXTURE!, "utf8")).then((t) => JSON.parse(t) as Record<string, { from: string; text: string }[]>).catch(() => null) : null;
  const rows = fixture ? fixture[normalizePath(path)] ?? [] : await sanityFetch<{ _key: string; from: string; text: string }[] | null>(q.TEXT_SWAPS_QUERY, { path: normalizePath(path) });
  const out: Record<string, string> = {};
  for (const r of rows || []) if (typeof r?.from === "string" && typeof r.text === "string") out[r.from] = r.text;
  return out;
});

/** A page's overrides (TTR-6281; lib/page-overrides.ts): the approved main heading and added sections. None when Sanity has none or can't be reached, so
 *  the page shows its built-in words as before. Drafts on a TTR OS preview (sanityFetch). */
export const getPageOverrides = cache(async (path: string): Promise<PageOverrides> => {
  // The before and after check only: overrides from a local file instead of Sanity. Never set on Vercel.
  const fixture = process.env.PAGE_OVERRIDES_FIXTURE && !process.env.VERCEL_ENV ? await import("node:fs/promises").then((fs) => fs.readFile(process.env.PAGE_OVERRIDES_FIXTURE!, "utf8")).then((t) => JSON.parse(t) as Record<string, PageOverrides>).catch(() => null) : null;
  const row = fixture ? fixture[normalizePath(path)] ?? null : await sanityFetch<PageOverrides | null>(q.PAGE_OVERRIDES_QUERY, { path: normalizePath(path) });
  return row && typeof row === "object" ? { h1: typeof row.h1 === "string" ? row.h1 : null, addedSections: Array.isArray(row.addedSections) ? row.addedSections : [] } : {};
});
