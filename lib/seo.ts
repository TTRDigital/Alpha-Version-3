import type { Metadata } from "next";
import type { Atom, Page, RichText, SiteSettings } from "@/lib/types";
import { absUrl, plainText, SITE_URL } from "./site.ts";
import { retiredPages, schemaNavName, servicePaths } from "../content/site.ts";
import { overrideFor } from "./seo-overrides.ts";

const atomsOf = (p: Page): Atom[] => p.sections.flatMap((s) => s.atoms);

/** First paragraph of the page (its own words), for pages that have no meta description yet. */
export function firstText(p: Page): string {
  for (const a of atomsOf(p)) if (a._type === "rt") { const t = plainText(a.body as never); if (t.length > 40) return t; }
  return "";
}

function clip(s: string, n = 158) {
  if (s.length <= n) return s;
  const cut = s.slice(0, n - 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

export const isNoindex = (p: Pick<Page, "seo">) => /noindex/i.test(p.seo?.robots || "");

/** Title, description, canonical (always the page's own https address), robots and share tags. What seo/overrides.json holds for the page wins over the page's own. */
export function pageMetadata(p: Page, settings: SiteSettings): Metadata {
  const brand = settings.businessName;
  const o = overrideFor(p.path);
  const title = o.title || p.seo.title || (`${p.title} | ${brand}`.length <= 60 ? `${p.title} | ${brand}` : p.title);
  const description = o.description || p.seo.description || (/noindex/i.test(p.seo.robots || "") ? "" : clip(p.excerpt || firstText(p)));
  const url = o.canonical ? absUrl(o.canonical.replace(/^https?:\/\/[^/]+/i, "")) : absUrl(p.path);
  const noindex = isNoindex(p);
  const ogImage = p.seo.ogImage || settings.defaultOgImage;
  const article = p.kind === "post";
  return {
    title: { absolute: title },
    description: description || undefined,
    alternates: { canonical: url },
    robots: noindex ? { index: false, follow: false } : { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    openGraph: {
      title: (o.title ? "" : p.seo.ogTitle) || title,
      description: (o.description ? "" : p.seo.ogDescription) || description || undefined,
      url,
      siteName: brand,
      locale: "en_US",
      type: article ? "article" : "website",
      ...(article && p.date ? { publishedTime: p.date, modifiedTime: p.modified || p.date, authors: p.author ? [p.author] : undefined } : {}),
      images: ogImage ? [{ url: ogImage.startsWith("http") ? ogImage : absUrl(ogImage), width: 1200, height: 630 }] : undefined,
    },
    twitter: { card: "summary_large_image", title: (o.title ? "" : p.seo.ogTitle) || title, description: (o.description ? "" : p.seo.ogDescription) || description || undefined },
  };
}

/** The business, on every page. Town and ZIP only; no ratings or reviews markup. */
export function businessJsonLd(s: SiteSettings) {
  return {
    "@context": "https://schema.org",
    "@type": "HomeAndConstructionBusiness",
    "@id": `${SITE_URL}/#business`,
    name: s.businessName,
    url: `${SITE_URL}/`,
    logo: absUrl("/images/brand/icon-512.png"),
    image: absUrl(s.defaultOgImage || "/og/home.jpg"),
    telephone: s.phoneE164,
    ...(s.email ? { email: s.email } : {}),
    address: { "@type": "PostalAddress", addressLocality: s.locality, addressRegion: s.region, postalCode: s.postalCode, addressCountry: "US" },
    // Always open: they go to the client (Kia, Dec 8). In the schema only, never shown on the page.
    openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: "00:00", closes: "23:59" }],
    ...(s.geo ? { geo: { "@type": "GeoCoordinates", latitude: s.geo.latitude, longitude: s.geo.longitude } } : {}),
    areaServed: s.areaServed.map((name) => ({ "@type": /County/.test(name) ? "AdministrativeArea" : "City", name })),
    sameAs: s.socials.map((x) => x.href),
    parentOrganization: { "@id": ORG_ID },
    // The services in the menu, as on the live site's schema
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Hardscaping, masonry and landscaping services",
      itemListElement: services(s).map((x) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: x.label, url: absUrl(x.href), provider: { "@id": BUSINESS_ID } } })),
    },
  };
}

const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const BUSINESS_ID = `${SITE_URL}/#business`;
const personId = (slug: string) => `${SITE_URL}/#/schema/person/${slug}`;

/** The service pages (content/site.ts servicePaths), named as in the menu. */
function services(s: SiteSettings) {
  const navName = new Map(s.headerNav.flatMap((n) => [n, ...(n.children || [])]).map((c) => [c.href, c.label]));
  return servicePaths.filter((p) => navName.has(p)).map((href) => ({ href, label: schemaNavName(href, navName.get(href)!) }));
}

function imageObject(src: string, extra: { id?: string; alt?: string; width?: number; height?: number } = {}) {
  const url = src.startsWith("http") ? src : absUrl(src);
  return { "@type": "ImageObject", ...(extra.id ? { "@id": extra.id } : {}), url, contentUrl: url, ...(extra.width ? { width: extra.width } : {}), ...(extra.height ? { height: extra.height } : {}), ...(extra.alt ? { caption: extra.alt } : {}) };
}

/** Sitewide: the organization behind the site (logo, profiles) and the website itself. */
export function organizationJsonLd(s: SiteSettings) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: s.businessName,
    url: `${SITE_URL}/`,
    telephone: s.phoneE164,
    logo: imageObject("/images/brand/icon-512.png", { id: `${SITE_URL}/#logo`, width: 512, height: 512, alt: s.businessName }),
    image: { "@id": `${SITE_URL}/#logo` },
    sameAs: s.socials.map((x) => x.href),
  };
}

export function websiteJsonLd(s: SiteSettings) {
  return { "@context": "https://schema.org", "@type": "WebSite", "@id": WEBSITE_ID, url: `${SITE_URL}/`, name: s.businessName, publisher: { "@id": ORG_ID }, inLanguage: "en-US" };
}

/** An author's page: ProfilePage about the Person. */
export function profileJsonLd(p: Page, s: SiteSettings) {
  const slug = p.authorSlug || p.path.split("/")[2] || "";
  const a = s.authors.find((x) => x.slug === slug);
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": absUrl(p.path),
    url: absUrl(p.path),
    name: p.seo.title || p.title,
    isPartOf: { "@id": WEBSITE_ID },
    mainEntity: { "@type": "Person", "@id": personId(slug), name: a?.name || p.title, ...(a?.role ? { jobTitle: a.role } : {}), ...(a?.bio ? { description: a.bio } : {}), url: absUrl(p.path), worksFor: { "@id": ORG_ID } },
  };
}

export function breadcrumbJsonLd(p: Page, titleOf: (path: string) => string | undefined) {
  const parts = p.path.split("/").filter(Boolean);
  const items = [{ name: "Home", path: "/" }];
  for (let i = 1; i < parts.length; i++) {
    const path = `/${parts.slice(0, i).join("/")}/`;
    const t = titleOf(path);
    if (t) items.push({ name: t, path });
  }
  if (p.path !== "/") items.push({ name: p.title, path: p.path });
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absUrl(it.path) })),
  };
}

/** Questions and answers that are visible on the page: FAQ blocks, or a post's FAQ section (H3 questions under an FAQ heading). */
export function visibleFaqs(p: Page): { q: string; a: string }[] {
  const out: { q: string; a: string }[] = [];
  for (const a of atomsOf(p)) if (a._type === "faq") for (const it of a.items) { const ans = plainText(it.answer as never); if (it.question && ans) out.push({ q: it.question, a: ans }); }
  if (out.length || p.kind !== "post") return out;
  const blocks = atomsOf(p).flatMap((a) => (a._type === "rt" ? a.body : [])) as RichText;
  let inFaq = false; let cur: { q: string; a: string } | null = null;
  const text = (b: unknown) => plainText([b] as never);
  for (const b of blocks as { style?: string }[]) {
    const t = text(b);
    if (b.style === "h2") { if (cur?.a) out.push(cur); cur = null; inFaq = /faq|frequently asked|questions/i.test(t); continue; }
    if (!inFaq) continue;
    if ((b.style === "h3" || b.style === "h4") && /\?\s*$/.test(t)) { if (cur?.a) out.push(cur); cur = { q: t, a: "" }; continue; }
    if (cur && (!b.style || b.style === "normal")) cur.a = `${cur.a} ${t}`.trim();
  }
  if (cur?.a) out.push(cur);
  return out;
}

export function faqJsonLd(faqs: { q: string; a: string }[]) {
  return { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };
}

export function postJsonLd(p: Page, s: SiteSettings) {
  const img = p.featuredImage || p.heroImage;
  const a = s.authors.find((x) => x.slug === p.authorSlug);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${absUrl(p.path)}#article`,
    headline: p.title,
    mainEntityOfPage: { "@id": absUrl(p.path) },
    isPartOf: { "@id": WEBSITE_ID },
    datePublished: p.date,
    dateModified: p.modified || p.date,
    // A post whose author archive is retired (an old WordPress user) is credited to the organization in the schema
    author: p.authorSlug && !retiredPages.includes(`/author/${p.authorSlug}/`)
      ? { "@type": "Person", "@id": personId(p.authorSlug), name: a?.name || p.author || s.businessName, url: absUrl(`/author/${p.authorSlug}/`), ...(a?.role ? { jobTitle: a.role } : {}) }
      : { "@type": "Organization", "@id": ORG_ID, name: s.businessName },
    publisher: { "@id": ORG_ID },
    ...(img ? { image: imageObject(img.src, { id: `${absUrl(p.path)}#primaryimage`, alt: img.alt, width: img.width, height: img.height }) } : {}),
    ...(p.categories?.length ? { articleSection: p.categories } : {}),
    inLanguage: "en-US",
    ...(p.seo.description ? { description: p.seo.description } : {}),
  };
}

export function webPageJsonLd(p: Page, description?: string) {
  const img = p.heroImage || p.featuredImage;
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": absUrl(p.path),
    url: absUrl(p.path),
    name: p.seo.title || p.title,
    ...(description ? { description } : {}),
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": BUSINESS_ID },
    ...(img ? { primaryImageOfPage: imageObject(img.src, { id: `${absUrl(p.path)}#primaryimage`, alt: img.alt, width: img.width, height: img.height }) } : {}),
    inLanguage: "en-US",
    potentialAction: [{ "@type": "ReadAction", target: [absUrl(p.path)] }],
  };
}
