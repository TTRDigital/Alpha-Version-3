import "server-only";
import { getAllPages, getPage, type Light } from "@/lib/content";
import { plainText } from "@/lib/site";
import type { Page } from "@/lib/types";

export const wordsOf = (page?: Page) => plainText((page?.sections || []).flatMap((s) => s.atoms).flatMap((a) => (a._type === "rt" ? a.body : [])) as never);

/** Card summary: the post's opening words, as WordPress showed them. */
export function excerptOf(text: string) {
  const w = text.split(/\s+/).filter(Boolean);
  return w.length > 20 ? `${w.slice(0, 20).join(" ")}…` : text;
}

/** Every blog post, newest first: for the blog lists, the feed and the cards under a post. */
export async function getPosts(): Promise<Light[]> {
  const posts = (await getAllPages()).filter((p) => p.kind === "post");
  const filled = await Promise.all(posts.map(async (p) => {
    if (!p.created) return [p];
    // An article from the TTR OS content engine: its card shows what the page at its address has. No page, no card.
    const page = await getPage(p.path);
    if (!page) return [];
    const { title, date, author, authorSlug, featuredImage, heroImage, excerpt } = page;
    return [{ ...p, title, date, author, authorSlug, featuredImage, heroImage, excerpt: excerpt || excerptOf(wordsOf(page)) }];
  }));
  return filled.flat().sort((a, b) => (b.date || b.created || "").localeCompare(a.date || a.created || ""));
}
