import type { Atom, RichText, Section } from "@/lib/types";

/**
 * Two texts that mentioned a license. The FAQ question asked about one too, but its answer speaks only of insurance: "Yes,
 * Alpha Hardscapes is insured, …". So it asks only what the answer says. The winter article sends readers to a local
 * hardscaper.
 *
 * Sanity may hold its own copy of a page and wins over the built-in one (content/legacy/site.data.ts), so these apply to
 * whatever a page reads (withoutEmail in lib/content.ts). They match only the exact old words, so new wording from the Studio is
 * left as it is. Once the words are right in both copies, this can go.
 */
const QUESTION = { was: "Are you licensed and insured?", now: "Are you insured?" };
const SENTENCE = { was: "speak with a licensed hardscaper for an on-site quote", now: "speak with a local hardscaper for an on-site quote" };

type Block = { children?: { text?: string }[] };
const reword = (body: RichText) => (body as Block[]).map((b) => (b.children
  ? { ...b, children: b.children.map((c) => (c.text ? { ...c, text: c.text.replace(SENTENCE.was, SENTENCE.now) } : c)) }
  : b)) as RichText;

function fix(a: Atom): Atom {
  if (a._type === "faq") return { ...a, items: a.items.map((it) => (it.question?.trim() === QUESTION.was ? { ...it, question: QUESTION.now } : it)) };
  if (a._type === "rt") return { ...a, body: reword(a.body) };
  return a;
}

export const withInsuredWords = (s: Section): Section => ({ ...s, atoms: s.atoms.map(fix) });
