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
  return { ...settings, forms: settings.forms.map(quoteFields) };
});

const CONSENT = "I consent to receive SMS notifications, alerts & occasional marketing communications from Alpha Hardscapes. Message frequency varies. Message & data rates may apply. Text HELP for assistance. You can reply STOP to unsubscribe at any time.";

/**
 * Every quote form asks the same six things, in this order: name, phone, email, project address,
 * a "Describe your project" box and the SMS consent line. The form's own fields are kept where
 * they match (so submissions arrive under the same field IDs as before); the rest of the old
 * questions (property type, service, square footage, date, budget, ZIP) are left out.
 */
function quoteFields(form: FormDef): FormDef {
  const f = form.fields;
  const find = (test: (x: FormField) => boolean) => f.find(test);
  const name = find((x) => x.type === "text" && /name/i.test(x.label)) || { id: "name", type: "text", label: "Name" };
  const phone = find((x) => x.type === "tel") || { id: "phone", type: "tel", label: "Phone" };
  const email = find((x) => x.type === "email") || { id: "email", type: "email", label: "Email" };
  const address = find((x) => x.type === "text" && /address/i.test(x.label)) || { id: "project_address", type: "text", label: "Project Address" };
  const about = find((x) => x.type === "textarea") || { id: "project_details", type: "textarea", label: "Describe your project", placeholder: "What are you hoping to build, and anything we should know about the site" };
  const consent = find((x) => x.type === "acceptance") || { id: "sms_consent", type: "acceptance", label: "", text: CONSENT };
  return {
    ...form,
    fields: [
      { ...name, required: true },
      { ...phone, required: true },
      { ...email, required: true },
      { ...address, required: true },
      { ...about, required: false },
      { ...consent, text: consent.text || CONSENT, required: true },
    ],
  };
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
