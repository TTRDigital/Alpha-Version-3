import type { Page, RichText } from "@/lib/types";

/**
 * Texting words for the two legal pages (TTR-2575, TTR-5061). Carriers and Twilio read them before a business may text.
 * They are added when a page is read (lib/content.ts), not in the generated copy, so they also show if the page moves into
 * Sanity. A page that already has a "Text Messages" heading is left alone: from then on Sanity's words win.
 *
 * The consent box is in lib/forms.ts. It asks for notifications, alerts and occasional marketing, so the words here say the same.
 */

/** Shown as "Last Updated" on both pages. Set it to the day the words go live. */
export const TEXTING_UPDATED = "12/23/2026";

export const TEXTING_WORDS: Record<string, { heading: string; text: string }> = {
  "/privacy-policy/": {
    heading: "Text Messages (SMS)",
    text: "If you give us your mobile number and agree to receive texts, Alpha Hardscapes uses it to send you texts such as replies to your requests, estimate follow-ups and occasional marketing messages. Message frequency varies. Message and data rates may apply. Reply STOP at any time to stop texts, or HELP for help. We never sell or share your mobile number or your texting consent with third parties or affiliates for their marketing.",
  },
  "/terms-and-conditions/": {
    heading: "Text Messages",
    text: "When you opt in, Alpha Hardscapes may text you about your requests and estimates, and occasionally with marketing messages. Message frequency varies. Message and data rates may apply. Reply STOP to cancel at any time; you will get one text confirming it. Reply HELP for help, or call 475-227-6896. Consent to texts is not a condition of any purchase. Carriers are not liable for delayed or undelivered messages.",
  },
};

type Block = RichText[number] & { children?: { _type: string; _key?: string; text?: string; marks?: string[] }[] };
const textOf = (b: Block) => (b.children || []).map((c) => c.text || "").join("");
const isHeading = (b: Block) => /^h\d$/.test(String(b.style || ""));
const block = (key: string, style: string, text: string): Block => ({ _type: "block", _key: key, style, markDefs: [], children: [{ _type: "span", _key: `${key}-t`, text, marks: [] }] });
const retext = (b: Block, text: string): Block => ({ ...b, children: [{ ...(b.children || [])[0], text }] }) as Block;

/** The page with its texting section, before "Contact Us" (which moves up one number) or at the end. Other pages come back unchanged. */
export function withTextingWords<T extends Page | undefined>(page: T): T {
  const words = page && TEXTING_WORDS[page.path];
  if (!page || !words) return page;
  const blocks = page.sections.flatMap((s) => s.atoms.flatMap((a) => (a._type === "rt" ? (a.body as Block[]) : [])));
  if (blocks.some((b) => isHeading(b) && /text messages/i.test(textOf(b)))) return page;

  const last = page.sections.flatMap((s) => s.atoms).filter((a) => a._type === "rt").at(-1);
  if (!last) return page;
  const add = (body: Block[]): Block[] => {
    const dated = body.map((b) => (/^Last Updated:/i.test(textOf(b)) ? retext(b, `Last Updated: ${TEXTING_UPDATED}`) : b));
    const at = dated.findIndex((b) => isHeading(b) && /^\d+\.\s*Contact Us$/i.test(textOf(b).trim()));
    if (at < 0) return [...dated, block("texting-h", "h3", words.heading), block("texting-p", "normal", words.text)];
    const n = parseInt(textOf(dated[at]), 10);
    return [...dated.slice(0, at), block("texting-h", "h3", `${n}. ${words.heading}`), block("texting-p", "normal", words.text), retext(dated[at], `${n + 1}. Contact Us`), ...dated.slice(at + 1)];
  };
  return { ...page, sections: page.sections.map((s) => ({ ...s, atoms: s.atoms.map((a) => (a === last && a._type === "rt" ? { ...a, body: add(a.body as Block[]) as RichText } : a)) })) };
}
