import { isRenderable, type ContentPageDoc } from "./content-page.ts";

type Block = { _type: string; style?: string; listItem?: string; children?: { text?: string }[] };

/** A short line that opens like an author line, whoever it names. */
const LINE = /^(?:written )?by [^.]{2,80}\.?$/i;
/** "By <name>" or "Written by <name>", alone or with the founder's role. Nothing else may follow, so that no second name gets lost. */
const NAMED = /^(?:written )?by ([^,.]+?)(?:, (?:owner|founder)(?: (?:and|&) hardscaping specialist)? (?:of|at) Alpha Hardscapes)?\.?$/i;

/**
 * The engine writes an article's author as a line of its own in the opening words: "By <name>". When it names one of the
 * site's authors (Site settings → Authors), the line leaves the opening words and becomes the page's author, so that the
 * page shows it once, in the site's own way. A line that says anything else (an unknown name, a reviewer, a date) stays
 * in the text as it was written, and so do two such lines, or a line without which the page would have no words.
 */
export function withByline<T extends ContentPageDoc | null | undefined>(doc: T, authors: { slug?: string | null; name?: string | null }[]): T {
  if (!Array.isArray(doc?.intro)) return doc;
  const lines = (doc.intro as unknown as Block[]).flatMap((b, at) => {
    if (b?._type !== "block" || (b.style || "normal") !== "normal" || b.listItem) return [];
    const text = (b.children || []).map((c) => c?.text || "").join("").replace(/\s+/g, " ").trim();
    return LINE.test(text) ? [{ at, name: NAMED.exec(text)?.[1].toLowerCase() }] : [];
  });
  if (lines.length !== 1) return doc;
  const author = authors.find((a) => a.slug && a.name && a.name.toLowerCase() === lines[0].name);
  if (!author) return doc;
  const signed = { ...doc, intro: doc.intro.filter((_, i) => i !== lines[0].at), author: author.name, authorSlug: author.slug } as T;
  return isRenderable(signed) || !isRenderable(doc) ? signed : doc;
}
