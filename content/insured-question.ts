import type { FaqAtom } from "@/lib/types";

/**
 * The question asked about a license too, but its answer speaks only of insurance: "Yes, Alpha Hardscapes is insured, …".
 * So it asks only what the answer says.
 *
 * Sanity may hold its own copy of a page and wins over the built-in one (content/legacy/site.data.ts), so this applies to
 * whatever a page reads (withoutEmail in lib/content.ts). It matches only the exact old question, so new wording from the
 * Studio is left as it is. Once the question is right in both copies, this can go.
 */
const WAS = "Are you licensed and insured?";
const NOW = "Are you insured?";

export const withInsuredQuestion = (items: FaqAtom["items"]): FaqAtom["items"] =>
  items.map((it) => (it.question?.trim() === WAS ? { ...it, question: NOW } : it));
