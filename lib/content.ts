import "server-only";
import { cache } from "react";
import { sanityFetch } from "@/lib/sanity/client";
import * as q from "@/lib/sanity/queries";
import { fallbackPages, fallbackSettings, retiredPages } from "@/content/site";
import type { Atom, BeforeAfterAtom, FormDef, FormField, Page, RichText, Section, SiteSettings } from "@/lib/types";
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

const BUDGETS = ["Less than $5,000", "$5,000 - $15,000", "$15,000 - $30,000", "$30,000 - $50,000", "$50,000 - $70,000", "$70,000 - $80,000", "$80,000+"];
const CONSENT = "I consent to receive SMS notifications, alerts & occasional marketing communications from Alpha Hardscapes. Message frequency varies. Message & data rates may apply. Text HELP for assistance. You can reply STOP to unsubscribe at any time.";

/**
 * Every quote form asks the same seven things, in this order: name, phone, email, project address,
 * estimated budget, a "Describe your project" box and the SMS consent line. The form's own fields
 * are kept where they match (so submissions arrive under the same field IDs as before); the rest
 * of the old questions (property type, service, square footage, date, ZIP) are left out.
 */
function quoteFields(form: FormDef): FormDef {
  const f = form.fields;
  const find = (test: (x: FormField) => boolean) => f.find(test);
  const name = find((x) => x.type === "text" && /name/i.test(x.label)) || { id: "name", type: "text", label: "Name" };
  const phone = find((x) => x.type === "tel") || { id: "phone", type: "tel", label: "Phone" };
  const email = find((x) => x.type === "email") || { id: "email", type: "email", label: "Email" };
  const address = find((x) => x.type === "text" && /address/i.test(x.label)) || { id: "project_address", type: "text", label: "Project Address" };
  const budget = find((x) => x.type === "select" && /budget/i.test(x.label)) || { id: "field_e54083e", type: "select", label: "Estimated Budget" };
  const about = find((x) => x.type === "textarea") || { id: "project_details", type: "textarea", label: "Describe your project", placeholder: "What are you hoping to build, and anything we should know about the site" };
  const consent = find((x) => x.type === "acceptance") || { id: "sms_consent", type: "acceptance", label: "", text: CONSENT };
  return {
    ...form,
    fields: [
      { ...name, required: true },
      { ...phone, required: true },
      { ...email, required: true },
      { ...address, required: true },
      { ...budget, options: BUDGETS, placeholder: "Select a range", required: false },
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
  const valid = remote.filter((p) => p.title && /^\/([a-z0-9-]+\/)*$/.test(p.path || "") && !retiredPages.includes(p.path));
  const have = new Set(valid.map((p) => p.path));
  return [...valid, ...fallbackPages.filter((p) => !have.has(p.path))];
});

export const getPage = cache(async (path: string): Promise<Page | undefined> => {
  const p = normalizePath(path);
  const remote = await sanityFetch<Page | null>(q.PAGE_QUERY, { path: p });
  const page = remote?.title && remote.sections?.length ? { ...remote, seo: stripNulls(remote.seo || {}) as Page["seo"] } : fallbackPages.find((x) => x.path === p);
  return page && withoutEmail(page);
});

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
