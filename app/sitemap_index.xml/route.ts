import { getAllPages } from "@/lib/content";
import { absUrl, baseFor, SITE_URL } from "@/lib/site";

/** The live site's sitemap address (/sitemap.xml redirects here). Lists every indexable page. */
// Per request (the address depends on the host); the CDN still caches it for an hour.
export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

export async function GET(req: Request) {
  const base = baseFor(req);
  const url = (path: string) => absUrl(path).replace(SITE_URL, base);
  // Indexable pages only; author archives are never listed (Ben, Dec 8)
  const pages = (await getAllPages()).filter((p) => !/noindex/i.test(p.seo?.robots || "") && !p.path.startsWith("/author/"));
  const urls = pages
    .sort((a, b) => a.path.localeCompare(b.path))
    .map((p) => `  <url><loc>${esc(url(p.path))}</loc>${p.modified || p.date ? `<lastmod>${new Date(p.modified || p.date!).toISOString()}</lastmod>` : ""}</url>`)
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600", Vary: "Host" } });
}
