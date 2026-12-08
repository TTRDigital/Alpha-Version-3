import "server-only";
import { cache } from "react";
import { sanityFetch } from "@/lib/sanity/client";
import * as q from "@/lib/sanity/queries";
import { fallbackPages, fallbackSettings } from "@/content/site";
import type { BeforeAfterAtom, FormDef, FormField, Page, Section, SiteSettings } from "@/lib/types";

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
  return { ...settings, forms: settings.forms.map(withProjectBox) };
});

/** Every quote form gets a "Describe your project" box (before the consent line) unless it has one of its own. */
function withProjectBox(form: FormDef): FormDef {
  if (form.fields.some((f) => f.type === "textarea")) return form;
  const box: FormField = { id: "project_details", type: "textarea", label: "Describe your project", placeholder: "What are you hoping to build, and anything we should know about the site", required: false };
  const k = form.fields.findIndex((f) => f.type === "acceptance");
  const fields = k >= 0 ? [...form.fields.slice(0, k), box, ...form.fields.slice(k)] : [...form.fields, box];
  return { ...form, fields };
}

export const normalizePath = (p: string) => {
  const x = `/${p}/`.replace(/\/{2,}/g, "/").toLowerCase();
  return x;
};

/** Every page address: Sanity documents plus any built-in page Sanity does not have yet. */
export const getAllPages = cache(async (): Promise<Light[]> => {
  const remote = (await sanityFetch<Light[]>(q.ALL_PAGES_QUERY)) || [];
  const valid = remote.filter((p) => p.title && /^\/([a-z0-9-]+\/)*$/.test(p.path || ""));
  const have = new Set(valid.map((p) => p.path));
  return [...valid, ...fallbackPages.filter((p) => !have.has(p.path))];
});

export const getPage = cache(async (path: string): Promise<Page | undefined> => {
  const p = normalizePath(path);
  const remote = await sanityFetch<Page | null>(q.PAGE_QUERY, { path: p });
  if (remote?.title && remote.sections?.length) return { ...remote, seo: stripNulls(remote.seo || {}) as Page["seo"] };
  return fallbackPages.find((x) => x.path === p);
});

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
