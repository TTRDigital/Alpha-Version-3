import type { Atom, RichText, Section } from "@/lib/types";

/**
 * Corrections to the older pages: words left over from the paver page they were copied from, headings with nothing under
 * them, and two links that led to the wrong place.
 *
 * Sanity may hold its own copy of a page and wins over the built-in one (content/legacy/site.data.ts), and both have these
 * words. So the corrections apply to whatever a page reads (withoutEmail in lib/content.ts). They match only the exact old
 * text or link, so new wording from the Studio is left as it is. Once a text is right in both copies, its entry can go.
 */
type PageFixes = {
  /** A whole paragraph or box text → what stands there instead. */
  text?: Readonly<Record<string, string>>;
  /** Boxes left out: the text they had. */
  drop?: readonly string[];
  /** Headings left out for as long as nothing else is in their section. */
  empty?: readonly string[];
  /** The words of a button or list line, the address it had, and the one it gets. */
  links?: readonly (readonly [words: string, was: string, now: string])[];
};

const PAVER_REPAIR = "Contact Alpha Hardscapes today for a free estimate on your paver repair project. Our team will assess your needs and provide a detailed, no-obligation quote. We’re here to help with all your paver needs—whether it’s for your home or business.";

/** The closing quote paragraph of the paver repair page, in the words of the page it was copied to. */
const quoteFor = (project: string, was = "your pavers"): PageFixes => ({
  text: {
    [`Ready to restore the beauty and strength of ${was}? ${PAVER_REPAIR}`]:
      `Ready to plan your ${project}? Contact Alpha Hardscapes today for a free estimate. Our team will assess your needs and provide a detailed, no-obligation quote. We’re here to help, whether it’s for your home or business.`,
  },
});
const area = quoteFor("hardscaping or masonry project");
const reviewsLink: PageFixes = { links: [["Client Reviews", "/contact/", "/reviews/"]] };

const PAVER_TEAM = "Our team of seasoned paver professionals is committed to structural integrity and aesthetic excellence.";
const TEAM = "Our team of seasoned professionals is committed to structural integrity and aesthetic excellence.";

export const pageFixes: Readonly<Record<string, PageFixes>> = {
  "/fire-features-connecticut/": quoteFor("fire pit or fireplace"),
  "/outdoor-kitchens-connecticut/": quoteFor("outdoor kitchen"),
  "/chimney-installation-and-repair-connecticut/": quoteFor("chimney installation or repair"),
  "/stone-steps-connecticut/": quoteFor("stone steps"),
  "/thinstone-connecticut/": quoteFor("thin stone veneer project", "your paver"),
  "/service-areas/": area,
  "/fairfield-county-ct/": area,
  "/new-haven-county-ct/": area,
  "/hartford-county-ct/": area,
  "/glastonbury/": area,
  "/southington/": area,
  "/farmington/": area,
  "/berlin/": area,
  "/avon/": area,

  "/pool-builders-south-connecticut/": {
    text: {
      // The 12% and 80% were figures for patios. The page's opening words promise "the beauty and value of your property".
      "A professionally installed patio can raise property value by up to 12%, offering up to an 80% ROI.":
        "Every pool project is designed to enhance both the beauty and value of your property.",
      "Well-designed patios provide a defined space for gatherings, cookouts, or quiet evenings outdoors.":
        "A well-designed pool area provides a defined space for gatherings, cookouts, or quiet evenings outdoors.",
      "With the right materials and grading, outdoor pavers can endure Connecticut’s freeze-thaw cycles for years to come.":
        "With the right materials and grading, the pavers around your pool can endure Connecticut’s freeze-thaw cycles for years to come.",
      "From fieldstone walkways to custom inlaid patio designs, your outdoor spaces can reflect your personal taste and complement your home’s architecture.":
        "From the shape of the pool to its finishes and materials, your outdoor space can reflect your personal taste and complement your home’s architecture.",
      "When it comes to walkway and patio pavers in Cheshire, Connecticut, Alpha Hardscapes stands out for our precision craftsmanship, local knowledge, client-centered approach, and commitment to long-lasting quality. We don’t just build hardscapes — we shape outdoor experiences tailored to Connecticut living.":
        "When it comes to building pools in Cheshire, Connecticut, Alpha Hardscapes stands out for our precision craftsmanship, local knowledge, client-centered approach, and commitment to long-lasting quality. We don’t just build hardscapes — we shape outdoor experiences tailored to Connecticut living.",
      [PAVER_TEAM]: TEAM,
    },
    drop: ["Walkways create a polished first impression and enhance the flow of your hardscape."],
    empty: ["Featured Pool Projects"],
  },
  "/deck-builders-connecticut/": {
    text: {
      [PAVER_TEAM]: TEAM,
      "We use top-quality natural stone, pavers, and fieldstone sourced for durability and visual appeal.":
        "We use high-quality materials from trusted, leading brands, chosen for durability and visual appeal.",
    },
    empty: ["Featured Deck Projects"],
  },

  "/landing-page/": reviewsLink,
  "/optin/": reviewsLink,
  // The line shows the ads' number, like the rest of this ad page, but called the main one
  "/masonry/walkway-patio-masonry-optin/": { links: [["(472) 203-3284", "tel:+14752276896", "tel:+14722033284"]] },
};

type Block = { _type: string; children?: { text?: string }[] };
const textOf = (b: Block) => (b.children || []).map((c) => c.text || "").join("").trim();

/** The page's sections with its corrections; a page without any gets its own back. */
export function withPageFixes(path: string, sections: Section[]): Section[] {
  const fixes = Object.hasOwn(pageFixes, path) ? pageFixes[path] : undefined;
  if (!fixes) return sections;
  const reword = (body: RichText) => (body as Block[]).map((b) => {
    const now = fixes.text?.[textOf(b)];
    return now ? { ...b, children: [{ ...b.children![0], text: now }] } : b;
  }) as RichText;
  const linkFor = (words: string, href: string) => fixes.links?.find(([w, was]) => w === words && was === href)?.[2] || href;
  const fix = (a: Atom): Atom[] => {
    if (a._type === "rt") return [{ ...a, body: reword(a.body) }];
    if (a._type === "box" && a.text) return fixes.drop?.includes(a.text) ? [] : [{ ...a, text: fixes.text?.[a.text] || a.text }];
    if (a._type === "btn" && a.href) return [{ ...a, href: linkFor(a.label, a.href) }];
    if (a._type === "list") return [{ ...a, items: a.items.map((it) => (it.href ? { ...it, href: linkFor((it.body as Block[]).map(textOf).join(" "), it.href) } : it)) }];
    return [a];
  };
  const isEmpty = ({ atoms: [a, ...rest] }: Section) => a?._type === "hdg" && !rest.length && !!fixes.empty?.includes(a.text);
  return sections.filter((s) => !isEmpty(s)).map((s) => ({ ...s, atoms: s.atoms.flatMap(fix) }));
}
