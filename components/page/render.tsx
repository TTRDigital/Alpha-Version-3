import { notFound, permanentRedirect } from "next/navigation";
import { guessPath } from "@/lib/guess";
import type { Metadata } from "next";
import { getAllPages, getPage, getPageOverrides, getPhotoSwaps, getPosts, getSettings, getTextSwaps } from "@/lib/content";
import { applyTextSwaps } from "@/lib/text-swaps";
import { applyPageOverrides } from "@/lib/page-overrides";
import { PhotoSwaps } from "@/components/ui/PhotoSwaps";
import { pagePhotoSwaps } from "@/lib/page-photos";
import { breadcrumbJsonLd, faqJsonLd, firstText, isNoindex, pageMetadata, postJsonLd, profileJsonLd, visibleFaqs, webPageJsonLd } from "@/lib/seo";
import { plainText, readingTime } from "@/lib/site";
import { JsonLd, PageJsonLd } from "@/components/blocks/JsonLd";
import { ArchiveView, HomeView, PageView, PostView, ThankYouView, isThankYou } from "./PageView";

/** Card summary: the post's opening words, as WordPress showed them. */
function excerptOf(text: string) {
  const w = text.split(/\s+/).filter(Boolean);
  return w.length > 20 ? `${w.slice(0, 20).join(" ")}…` : text;
}

export async function metadataFor(path: string): Promise<Metadata> {
  const [page, settings] = await Promise.all([getPage(path), getSettings()]);
  if (!page) return {};
  return pageMetadata(page, settings);
}

/** Renders any address the live site has: pages, posts and blog lists. */
export async function renderPath(path: string) {
  const [page, settings, all, swaps, words, over] = await Promise.all([getPage(path), getSettings(), getAllPages(), getPhotoSwaps(path), getTextSwaps(path), getPageOverrides(path)]);
  if (!page) {
    // An old address with no explicit redirect: send it on to the page WordPress would have picked (one hop)
    const to = guessPath(path, all.filter((p) => !/noindex/i.test(p.seo?.robots || "")).map((p) => p.path));
    if (to) permanentRedirect(to);
    notFound();
  }
  const titleOf = (p: string) => all.find((x) => x.path === p)?.title;
  const faqs = visibleFaqs(page);
  const author = page.kind === "archive" && (page.archive === "author" || page.path.startsWith("/author/"));
  const ld: object[] = [author ? profileJsonLd(page, settings) : webPageJsonLd(page, page.seo.description || firstText(page).slice(0, 160)), breadcrumbJsonLd(page, titleOf)];
  if (faqs.length && !isNoindex(page)) ld.push(faqJsonLd(faqs));

  // The client's own word swaps (TTR-6111): body words in what the page shows only. The metadata and every JSON-LD block above keep the built-in copy.
  // and the words Kia approved for a page built in code (TTR-6281): its main heading and added sections, in what the page shows only, the same way
  const shown = applyPageOverrides(applyTextSwaps(page, words), over);
  let body: React.ReactNode;
  const contentH1 = page.sections.some((s) => s.atoms.some((a) => a._type === "hdg" && a.level === 1));
  if (isThankYou(page.path)) {
    // The site's own thank-you pages (after a quote form): one design for all of them
    body = <ThankYouView page={page} settings={settings} posts={await getPosts()} />;
  } else if (page.kind === "post" && contentH1) {
    // A post built like a page (the West Hartford location page): shown as a page, its own H1 kept.
    ld.push(postJsonLd(page, settings));
    body = <PageView page={page} settings={settings} />;
  } else if (page.kind === "post") {
    ld.push(postJsonLd(page, settings));
    const posts = await getPosts();
    const related = posts.filter((p) => p.path !== page.path && !/automation-my-facebook/.test(p.path)).slice(0, 3);
    body = <PostView page={page} settings={settings} related={related} />;
  } else if (page.kind === "archive") {
    const posts = (await getPosts()).filter((p) =>
      page.archive === "category" ? (p.categories || []).includes(page.category || page.path.split("/")[2]) : page.archive === "author" ? p.authorSlug === (page.authorSlug || page.path.split("/")[2]) : true,
    );
    // Reading time needs each post's text; the list only carries the summary, so estimate from the full post.
    const withMinutes = await Promise.all(posts.map(async (p) => {
      const full = await getPage(p.path);
      const words = plainText((full?.sections || []).flatMap((s) => s.atoms).flatMap((a) => (a._type === "rt" ? a.body : [])) as never);
      return { ...p, minutes: readingTime(words), excerpt: p.excerpt || excerptOf(words) };
    }));
    body = <ArchiveView page={page} settings={settings} posts={withMinutes} />;
  } else if (page.path === "/") {
    body = <HomeView page={shown} settings={settings} />;
  } else {
    body = <PageView page={shown} settings={settings} />;
  }
  return (
    <>
      {/* the client's own photo swaps on this page (TTR-6111), on top of the photos replaced in code for this page (lib/page-photos.ts): a client's Sanity swap wins; only the photos change, never the layout or SEO */}
      <PhotoSwaps swaps={{ ...pagePhotoSwaps(page.path), ...swaps }}>{body}</PhotoSwaps>
      <PageJsonLd path={page.path} />
      {ld.map((d, i) => <JsonLd key={i} data={d} />)}
    </>
  );
}
