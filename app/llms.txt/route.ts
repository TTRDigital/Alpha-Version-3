import { getAllPages, getSettings } from "@/lib/content";
import { absUrl, baseFor, SITE_URL } from "@/lib/site";

/** llms.txt (as on the live site): what the business does and where its main pages are, for AI tools. */
export const dynamic = "force-dynamic";

const MAIN = ["/", "/about-us/", "/reviews/", "/gallery/", "/frequently-asked-questions/", "/contact/", "/service-areas/"];
const SERVICES = ["/masonry/", "/walkway-patio-connecticut/", "/retaining-walls-connecticut/", "/stone-steps-connecticut/", "/thinstone-connecticut/", "/outdoor-kitchens-connecticut/", "/fire-features-connecticut/", "/outdoor-living-packages-connecticut/", "/pool-builders-south-connecticut/", "/deck-builders-connecticut/", "/chimney-installation-and-repair-connecticut/", "/landscaping/", "/repairs-maintenance-connecticut/", "/seasonal-clean-up/"];
const AREAS = ["/hartford-county-ct/", "/new-haven-county-ct/", "/fairfield-county-ct/", "/locations/"];

export async function GET(req: Request) {
  const [pages, s] = await Promise.all([getAllPages(), getSettings()]);
  const base = baseFor(req);
  const live = pages.filter((p) => !/noindex/i.test(p.seo?.robots || ""));
  const byPath = new Map(live.map((p) => [p.path, p]));
  const link = (path: string, name?: string) => (byPath.has(path) ? `- [${name || byPath.get(path)!.title}](${absUrl(path).replace(SITE_URL, base)})` : "");
  // Service names as in the menu where the menu has the page
  const navName = new Map(s.headerNav.flatMap((n) => [n, ...(n.children || [])]).map((c) => [c.href, c.label]));
  const towns = live.filter((p) => /^\/(avon|berlin|farmington|glastonbury|southington)\/$|west-hartford/.test(p.path));
  const posts = live.filter((p) => p.kind === "post" && !towns.includes(p)).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const lines = [
    `# ${s.businessName}`,
    "",
    `> Hardscaping, masonry and landscaping contractor serving New Haven, Hartford and Fairfield counties in Connecticut: patios and walkways, retaining walls, stone steps, outdoor kitchens and fire features, pool and deck building, chimney work, landscaping, repairs and seasonal clean-up. Phone ${s.phoneE164.replace(/^\+1(\d{3})(\d{3})(\d{4})$/, "+1-$1-$2-$3")}.`,
    "",
    "## Main pages",
    ...MAIN.map((p) => link(p, p === "/" ? "Home" : undefined)),
    "",
    "## Services",
    ...SERVICES.map((p) => link(p, navName.get(p))),
    "",
    "## Areas",
    ...AREAS.map((p) => link(p)),
    ...towns.map((p) => link(p.path)),
    "",
    "## Blog",
    ...posts.map((p) => link(p.path)),
    "",
    "## More",
    link("/blog/", "Blog"),
    `- [Sitemap](${base}/sitemap_index.xml)`,
    "",
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "");
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600" } });
}
