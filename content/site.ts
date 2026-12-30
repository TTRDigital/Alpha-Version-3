/**
 * Built-in copy of the live site, used whenever Sanity is empty or unreachable.
 * Pages, navigation and forms come from the live site's content (generated file);
 * business facts are below. Location is town and ZIP only (never a street address).
 */
import { legacyPages, legacySite } from "./legacy/site.data.ts";
import type { Page, SiteSettings } from "@/lib/types";

/**
 * Off-topic old posts that are retired (Dec 8, 2026, build lane): not served, not in the sitemap or the blog lists;
 * each address 301s to the blog (redirects.ts).
 */
export const retiredPages = [
  "/uncategorized/how-do-i-automation-my-facebook-ad/",
  "/uncategorized/n8n-vs-make-com-in-2023/",
  // Old WordPress user archives with no Alpha author behind them (Ben, Dec 8): 301 to the blog
  "/author/grok/",
  "/author/kia/",
  "/author/ttrdigital/",
];

/** Old WordPress users whose bylines go to the site's named expert (Kia, Dec 8): no "Grok", "Kia kha" or "ttrdigital" on the site. */
export const retiredAuthors = ["grok", "kia", "ttrdigital"];
export const namedExpert = { author: "Sebastian Ullrich", authorSlug: "sebastian" };
export function withNamedExpert<T extends { authorSlug?: string; author?: string }>(p: T): T {
  return p.authorSlug && retiredAuthors.includes(p.authorSlug) ? { ...p, ...namedExpert } : p;
}

/** Served, but kept out of search and the sitemap (Ben, Dec 8): the remaining author archives. */
export const noindexPages = ["/author/ryan/", "/author/sebastian/"];
export const NOINDEX = "noindex";

/** Service pages (schema services, llms.txt). Pools included: Kia, Dec 8, overrides the Nov 19 no-pools line. */
export const servicePaths = [
  "/masonry/", "/walkway-patio-connecticut/", "/retaining-walls-connecticut/", "/stone-steps-connecticut/", "/thinstone-connecticut/",
  "/outdoor-kitchens-connecticut/", "/fire-features-connecticut/", "/outdoor-living-packages-connecticut/", "/pool-builders-south-connecticut/", "/deck-builders-connecticut/",
  "/chimney-installation-and-repair-connecticut/", "/landscaping/", "/repairs-maintenance-connecticut/", "/seasonal-clean-up/",
];

/**
 * Approved wording that replaces one paragraph of the generated copy, by the paragraph's key. It is here because every
 * page in the generated file shares one line, where any two open changes conflict.
 */
const approvedWording: Record<string, string> = {
  // Pools page, "installers" paragraph: no "above-ground" or "vinyl liner" (Kia, TTR-3383)
  "09c87d2a40e0": "Our pool installers specialize in creating one-of-a-kind pool installations that reflect your style. Whether you’re envisioning a family-friendly oasis or a sleek, modern retreat, we’ll help you select designs, finishes, and materials that turn your outdoor space into something extraordinary.",
};
const reword = (p: Page): Page => ({
  ...p,
  sections: p.sections.map((s) => ({
    ...s,
    atoms: s.atoms.map((a) => (a._type !== "rt" ? a : {
      ...a,
      body: a.body.map((b) => {
        const text = approvedWording[b._key || ""];
        return text ? { ...b, children: [{ ...b.children[0], text }] } : b;
      }),
    })),
  })),
});

/** Menu names Sebastian changed (Dec 29; TTR-6142, approved by Kia): the words in the menu only, at any depth; the link and the page's address stay. */
const NAV_NAMES: { label: string; href: string; to: string }[] = [{ label: "Retaining Walls", href: "/retaining-walls-connecticut/", to: "Walls" }];
/** The service's name in the structured data stays the built-in one (a menu name change is visible words only, never an SEO field). */
export const schemaNavName = (href: string, label: string) => NAV_NAMES.find((n) => n.href === href && n.to === label)?.label ?? label;
type NavLike = { label: string; href: string; children?: NavLike[] };
function renameNav<T extends NavLike>(items: T[]): T[] {
  return items.map((i) => {
    const hit = NAV_NAMES.find((n) => n.label === i.label && n.href === i.href);
    return { ...i, label: hit ? hit.to : i.label, ...(i.children ? { children: renameNav(i.children) } : {}) };
  });
}

export const fallbackPages = (legacyPages as unknown as Page[])
  .filter((p) => !retiredPages.includes(p.path))
  .map((p) => (noindexPages.includes(p.path) ? { ...p, seo: { ...p.seo, robots: NOINDEX } } : p))
  .map((p) => (p.kind === "post" ? withNamedExpert(p) : p))
  .map(reword);

export const fallbackSettings: SiteSettings = {
  businessName: "Alpha Hardscapes",
  phone: "(475) 227-6896",
  phoneE164: "+14752276896",
  locality: "New Haven",
  region: "CT",
  postalCode: "06510",
  // New Haven town centre, as in the live site's schema (not a street address)
  geo: { latitude: 41.3083, longitude: -72.9279 },
  hours: [
    { days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "08:00", closes: "17:00" },
    { days: ["Saturday"], opens: "09:00", closes: "13:00" },
  ],
  areaServed: [
    "New Haven County, CT", "Fairfield County, CT", "Hartford County, CT", "New Haven, CT", "Hamden, CT", "North Haven, CT", "West Haven, CT",
    "Cheshire, CT", "Wallingford, CT", "Branford, CT", "Guilford, CT", "Madison, CT", "Milford, CT", "Orange, CT", "Woodbridge, CT", "Shelton, CT",
    "Trumbull, CT", "Fairfield, CT", "Stratford, CT", "Avon, CT", "Berlin, CT", "Farmington, CT", "Glastonbury, CT", "Southington, CT", "West Hartford, CT",
  ],
  socials: [
    { label: "Facebook", href: "https://www.facebook.com/AlphaHardscapes" },
    { label: "Instagram", href: "https://www.instagram.com/alphahardscapes/" },
  ],
  // Short menu labels (same pages and links as the live menu)
  headerNav: renameNav((legacySite.headerNav as unknown as SiteSettings["headerNav"]).map((i) => ({ ...i, label: i.label === "Masonry Services Connecticut" ? "Masonry" : i.label === "Outdoor living" ? "Outdoor Living" : i.label }))),
  headerCta: { label: legacySite.headerCta?.label || "Book Your Quote", formKey: legacySite.headerCta?.formKey },
  footerNav: legacySite.footerNav as unknown as SiteSettings["footerNav"],
  popupHeading: legacySite.popupHeading,
  forms: legacySite.forms as unknown as SiteSettings["forms"],
  heroVideoUrl: "/images/brand/hero.mp4",
  heroPoster: { src: "/images/brand/hero-poster.webp", alt: "", width: 1094, height: 720 },
  logo: { src: "/images/brand/logo.webp", alt: "Alpha Hardscapes", width: 420, height: 59 },
  logoLight: { src: "/images/brand/logo-light.webp", alt: "Alpha Hardscapes", width: 420, height: 56 },
  defaultOgImage: "/og/home.jpg",
  authors: [
    {
      slug: "sebastian",
      name: "Sebastian Ullrich",
      role: "Founder & Hardscaping Specialist at Alpha Hardscapes",
      bio: "Sebastian Ullrich is the Founder and Hardscaping Specialist at Alpha Hardscapes, a hardscaping and outdoor living company serving Fairfield County, New Haven County, and the surrounding Southern Connecticut region. Based in Hamden, CT, and a graduate of Southern Connecticut State University, Sebastian brings hands-on field experience to every project, from patios and walkways to retaining walls and outdoor living spaces. He focuses on durable materials suited to New England's freeze-thaw climate, clean installation practices, and designs built to hold up season after season.",
    },
  ],
};
