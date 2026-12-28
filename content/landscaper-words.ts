import type { RichText } from "@/lib/types";

/**
 * One sentence in the backyard remodeling article, reworded: "a local landscaper". General advice to hire licensed trades
 * (electricians, plumbers, engineers) stays as it is.
 *
 * Sanity may hold its own copy of the article and wins over the built-in one (content/legacy/site.data.ts), so this
 * applies to whatever a page reads (lib/content.ts). It matches only the exact old words, so new wording from the Studio
 * is left as it is. Once the words are right in both copies, this can go.
 */
const WAS = "a licensed landscaper can verify the correct fall for your site";
const NOW = "a local landscaper can verify the correct fall for your site";

type Block = { children?: { text?: string }[] };

export const withLocalLandscaper = (body: RichText) => (body as Block[]).map((b) => (b.children?.some((c) => c.text?.includes(WAS))
  ? { ...b, children: b.children.map((c) => (c.text ? { ...c, text: c.text.replace(WAS, NOW) } : c)) }
  : b)) as RichText;
