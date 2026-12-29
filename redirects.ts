import wordpress from "./content/redirects.json" with { type: "json" };
import uploads from "./content/upload-redirects.json" with { type: "json" };
import { liveDestination } from "./lib/hidden.ts";

/**
 * 301 redirects carried over from WordPress: the redirects the live site
 * answered for old/alternative URLs (collected by probing it), so old
 * backlinks and indexed URLs keep landing on the right page. Unknown URLs
 * whose last part matches a page are also redirected at request time
 * (lib/site/guess.ts), like WordPress did.
 */
type Row = { source: string; destination: string; query?: Record<string, string> };

/**
 * Addresses that answered 404 on October 26, 2026, each sent to the closest
 * live page: links in three blog posts to posts that were never published,
 * and common shortcuts people and crawlers try.
 */
const moved: Row[] = [
  { source: "/uncategorized/updated-guide-to-hardscaping-pavers/", destination: "/blog/hardscaping-pavers-planning-your-outdoor-space/" },
  { source: "/uncategorized/what-to-ask-before-hiring-a-patio-contractor-in-connecticut/", destination: "/blog/hardscaping-pavers-contractor-complete-guide-to-planning-installation-and-maintenance/" },
  { source: "/uncategorized/safe-de-icing-for-paver-patios-stone-steps-and-walkways/", destination: "/blog/prepare-patio-for-winter-connecticut/" },
  // Linked from blog posts; WordPress' slug guess (lib/site/guess.ts) sent these on, now a plain rule.
  { source: "/patio-installation-cost-connecticut-cost-guide/", destination: "/blog/patio-installation-cost-connecticut-cost-guide/" },
  { source: "/outdoor-kitchen-cost-connecticut/", destination: "/blog/outdoor-kitchen-cost-connecticut/" },
  // Linked from the fire pit vs fireplace post (Nov 20 sweep, TTR-2513).
  { source: "/hardscaping-pavers-planning-your-outdoor-space/", destination: "/blog/hardscaping-pavers-planning-your-outdoor-space/" },
  { source: "/sitemap.xml", destination: "/sitemap_index.xml" },
  { source: "/contact-us/", destination: "/contact/" },
  { source: "/faq/", destination: "/frequently-asked-questions/" },
  { source: "/testimonials/", destination: "/reviews/" },
  { source: "/comments/feed/", destination: "/feed/" },
  { source: "/blog/feed/", destination: "/feed/" },
  // WordPress archive feeds and later pages of the lists (linked from the live site; the new lists show every post on one page)
  ...["ryan", "sebastian"].flatMap((a) => [
    { source: `/author/${a}/feed/`, destination: "/feed/" },
    { source: `/author/${a}/page/:n/`, destination: `/author/${a}/` },
  ]),
  // Retired author archives (content/site.ts retiredPages): the page, its feed and its later pages go to the blog
  ...["grok", "kia", "ttrdigital"].flatMap((a) => [
    { source: `/author/${a}/`, destination: "/blog/" },
    { source: `/author/${a}/feed/`, destination: "/feed/" },
    { source: `/author/${a}/page/:n/`, destination: "/blog/" },
  ]),
  ...["blog", "uncategorized"].flatMap((c) => [
    { source: `/category/${c}/feed/`, destination: "/feed/" },
    { source: `/category/${c}/page/:n/`, destination: `/category/${c}/` },
  ]),
  { source: "/blog/page/:n/", destination: "/blog/" },
  // Nested WordPress addresses found by the TTR OS site-move check (Dec 8; Search Console and crawl), one hop each
  { source: "/masonry/pool-builders-south-connecticut/", destination: "/pool-builders-south-connecticut/" },
  { source: "/masonry/retaining-walls-connecticut/", destination: "/retaining-walls-connecticut/" },
  { source: "/masonry/retaining-walls-connecticut/stone/", destination: "/stone/" },
  { source: "/masonry/retaining-walls-connecticut/wall-block/", destination: "/wall-block/" },
  { source: "/masonry/deck-builders/", destination: "/deck-builders-connecticut/" },
  { source: "/masonry/deck-builders-connecticut/", destination: "/deck-builders-connecticut/" },
  { source: "/masonry/repairs-maintenance-connecticut/", destination: "/repairs-maintenance-connecticut/" },
  { source: "/masonry/walkway-patio-connecticut/", destination: "/walkway-patio-connecticut/" },
  { source: "/chimney-installation-and-repair/", destination: "/chimney-installation-and-repair-connecticut/" },
  // An old stock photo of a stone wall (not carried over): Alpha's own stone retaining wall photo instead
  { source: "/wp-content/uploads/2025/06/stone-walls-image-3.jpg", destination: "/images/site/2026-07-retaining-wall-0282.webp" },
  // Retired off-topic posts (content/site.ts retiredPages)
  { source: "/uncategorized/how-do-i-automation-my-facebook-ad/", destination: "/blog/" },
  { source: "/uncategorized/n8n-vs-make-com-in-2023/", destination: "/blog/" },
  // The old CMS address
  { source: "/cms/", destination: "/studio/" },
  { source: "/cms/:path*", destination: "/studio/" },
];

/**
 * Old WordPress image addresses (/wp-content/uploads/…, including the optimised .webp copies) sent to the same
 * photo on the new site, so image search results and links to the photos keep working. Built from
 * docs/media-inventory.json and a crawl of the live site (Dec 8, 2026).
 */
export const redirectRows: Row[] = [...moved, ...(wordpress as Row[]), ...(uploads as Row[])];

export const redirects = redirectRows.map((r) => ({
  source: r.source,
  destination: liveDestination(r.destination), // a hidden page's old addresses go to its stand-in (lib/hidden.ts)
  statusCode: 301 as const,
  // WordPress shortlinks: /?p=123 and /?page_id=123
  ...(r.query ? { has: Object.entries(r.query).map(([key, value]) => ({ type: "query" as const, key, value })) } : {}),
}));
