import type { Atom, Page, RichText, Section } from "@/lib/types";

/**
 * Three sections added to existing pages: outdoor kitchens in Cheshire, choosing a masonry contractor, and more patio ideas.
 *
 * Sanity may hold its own copy of a page and wins over the built-in one (content/legacy/site.data.ts), so these are added to
 * whatever a page reads (withoutEmail in lib/content.ts) and show with either copy. When the page already has such a section,
 * for example because someone added it in the Studio, nothing is added, so it never shows twice.
 *
 * The safety lines, sources read in December 2026:
 * - Grills, 10 ft, and not under anything that can burn: https://www.cpsc.gov/s3fs-public/GasGrill_factsheet_2013.pdf. Makers
 *   allow a built-in grill under a roof only on their own terms, so the manual decides
 * - Wall permits over 3 ft, or with a surcharge: 2022 Connecticut State Building Code, 105.2 item 4 and R105.2 item 3. Railings
 *   above a drop: 1807.2.1.1. Both as in https://cms9files.revize.com/southingtonct25/Building%20Department/Retaining%20Walls%20effective%2010-01-2022,%20revised%2003-03-2026.pdf
 *   A new edition of the code is due: check them then
 * - Digging: https://portal.ct.gov/PURA/Gas-Pipeline-Safety/Call-Before-You-Dig/CBYD-Clearinghouse-and-Homeowners, https://cbyd.com/homeowner/faq
 * - Fire pits: towns set the rules, https://portal.ct.gov/deep/air/open-burning/open-burning--campfires-bonfires-fire-pits-chimineas
 */
const GRILL =
  "The U.S. Consumer Product Safety Commission says to use a gas grill at least 10 feet from your house or any building. Go closer only if the grill’s manual and your town’s building department both allow it. Never put a grill or oven under a wood pergola, eaves, branches, or a porch or carport roof that wasn’t built for cooking.";
const COVERED_KITCHEN =
  "A covered kitchen has to be designed as one: a built-in grill or oven whose manual allows a roof, the exhaust hood and clearances the manual calls for, and your town building department’s approval.";

/** Text with [links](/path/) → a paragraph, a heading ("## ", "### ") or a bullet ("- "). */
function block(key: string, line: string): RichText[number] {
  const [, mark = "", text] = /^(#{2,3} |- )?(.*)$/s.exec(line)!;
  const markDefs: { _type: "link"; _key: string; href: string }[] = [];
  const children = text.split(/(\[[^\]]+\]\([^)]+\))/).filter(Boolean).map((part, i) => {
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) markDefs.push({ _type: "link", _key: `${key}l${i}`, href: link[2] });
    return { _type: "span", _key: `${key}s${i}`, text: link ? link[1] : part, marks: link ? [`${key}l${i}`] : [] };
  });
  const list = mark === "- " ? { listItem: "bullet", level: 1 } : {};
  return { _type: "block", _key: key, style: mark.startsWith("#") ? `h${mark.trim().length}` : "normal", ...list, markDefs, children } as RichText[number];
}
const rich = (key: string, ...lines: string[]): RichText => lines.map((l, i) => block(`${key}${i}`, l));
const h2 = (key: string, text: string): Atom => ({ _type: "hdg", _key: key, level: 2, text });
const questions = (key: string, items: [question: string, ...answer: string[]][]): Atom => ({
  _type: "faq",
  _key: key,
  items: items.map(([question, ...answer], i) => ({ _key: `${key}${i}`, question, answer: rich(`${key}${i}a`, ...answer) })),
});

const kitchens: Section = {
  _key: "add-kitchens-cheshire",
  atoms: [
    h2("akc-h", "Outdoor Kitchens in Cheshire, CT"),
    {
      _type: "rt",
      _key: "akc-t",
      body: rich("akc-t", "An outdoor kitchen in Cheshire works best when it is planned together with the patio under it. Alpha Hardscapes builds outdoor kitchens, patios and fire features for homeowners in Southern Connecticut."),
    },
    questions("akc-q", [
      ["What does an outdoor kitchen need first?", "A firm, level surface. In Connecticut the ground freezes and thaws every winter, so the base under a patio matters as much as what you see on top. That is why we plan the kitchen and the patio as one project."],
      [
        "Where should the kitchen go?",
        "Out in the open, with room to walk around the cooking area and a separate spot to sit. Keep the grill side and the seating side apart so people are not in the cook’s way.",
        `${GRILL} ${COVERED_KITCHEN}`,
        "If you also want a fire pit, plan its spot at the same time, and ask your town’s fire marshal first whether you may have one and where. Never put any fire pit, wood or gas, under a roof, pergola or branches. See our [fire features](/fire-features-connecticut/).",
      ],
      ["Can it be part of a bigger project?", "Yes. A patio, a walkway and an outdoor kitchen can be planned as one project. Alpha also builds [retaining walls](/retaining-walls-connecticut/) for yards with a slope, and a [walkway and patio](/walkway-patio-connecticut/) can connect the kitchen to the house."],
      ["Do you work in Cheshire and nearby towns?", "Yes, we work with homeowners in Cheshire and across Southern Connecticut. See our pages for [Southington](/southington/) and [New Haven County](/new-haven-county-ct/)."],
    ]),
  ],
};

const masonry: Section = {
  _key: "add-masonry-contractor",
  atoms: [
    h2("amc-h", "Masonry Contractor in Connecticut"),
    {
      _type: "rt",
      _key: "amc-t",
      body: rich("amc-t", "Masonry is stonework that has to last through Connecticut winters. Alpha Hardscapes does masonry and masonry repair for homeowners across Southern Connecticut, including walls, steps, patios and walkways."),
    },
    questions("amc-q", [
      [
        "What masonry work does Alpha Hardscapes do?",
        "- [Retaining walls](/retaining-walls-connecticut/), in [wall block](/masonry/retaining-walls/wall-block-2/) and [natural stone](/masonry/retaining-walls/stone-3/)",
        "- [Stone steps](/stone-steps-connecticut/)",
        "- Patios and [walkways](/walkway-patio-connecticut/), in pavers and natural stone",
        "- [Repairs and maintenance](/repairs-maintenance-connecticut/) of existing stonework",
      ],
      ["Masonry or hardscaping: what is the difference?", "Hardscaping is the stone and paver work in your yard, such as patios, walks and walls. Masonry is the craft behind it: setting stone and block so it stays level and tight. We do both, so one contractor can handle a yard from the steps to the patio."],
      ["How do I choose a masonry contractor near me?", "Ask to see finished projects like yours, ask how the base under the work is built, and ask who will actually be on site."],
      ["Which towns do you serve?", "We work with homeowners across Southern Connecticut. Town pages include [Southington](/southington/), [Berlin](/berlin/) and [New Haven County](/new-haven-county-ct/)."],
    ]),
  ],
};

const patioIdeas = rich(
  "api",
  "## More backyard patio ideas for Connecticut homes",
  "The best backyard patio ideas in Connecticut start with how you will use the space: cooking, sitting by a fire, or walking out from the house. You can also combine ideas, such as a patio and a walkway in one project.",
  "Whoever digs should call 811 at least two full working days before, not counting the day of the call, and wait until every utility has marked its lines or said it has none there.",
  "### A natural stone patio",
  "Natural stone gives a patio a one-of-a-kind look. Pavers give a more uniform one. Our [paver patio vs natural stone patio](/uncategorized/paver-patio-vs-natural-stone-patio-connecticut/) guide and our [best patio materials](/blog/best-patio-materials-connecticut/) article compare them.",
  "### A patio with a walkway to the house",
  "A [walkway and patio](/walkway-patio-connecticut/) that match make the yard feel like one design instead of two projects.",
  "### A patio on a sloped yard",
  "If your yard slopes, a [retaining wall](/retaining-walls-connecticut/) can create a flat area for the patio. Plan the wall and the patio together. Under Connecticut’s building code, a retaining wall needs a building permit once it is over 3 feet tall, measured from the finished ground at the bottom of the wall to the finished ground at the top. A wall of any height needs one if it holds up extra load, called a surcharge, such as a driveway or a building. A patio or a slope above the wall can count too, so ask your town’s building department before you build. Ask too whether the edge needs a railing.",
  "### A patio with stone steps",
  "Where the patio sits above or below the house, [stone steps](/stone-steps-connecticut/) make the way down easy and look finished.",
  "### A patio built around an outdoor kitchen",
  `If you like to cook outside, plan the [outdoor kitchen](/outdoor-kitchens-connecticut/) and the patio together. ${GRILL} ${COVERED_KITCHEN}`,
  "### Which idea fits my yard?",
  "Think about three things: how many people you host, whether the yard slopes, and whether you want cooking, a fire, or both. Connecticut ground freezes and thaws every winter, so ask any contractor how the base under the patio is built. Our guide to [how long a paver patio lasts](/uncategorized/how-long-does-a-paver-patio-last/) explains why the base matters.",
);

type Block = { style?: string; children?: { text?: string }[] };
const headingOf = (b: Block) => (/^h[2-6]$/.test(b.style || "") ? (b.children || []).map((c) => c.text || "").join("") : "");
/** The headings under the page's title. */
const headingsOf = (s: Section) => s.atoms.flatMap((a) => (a._type === "hdg" && a.level > 1 ? [a.text] : a._type === "rt" ? (a.body as Block[]).map(headingOf).filter(Boolean) : []));

/** Each page's addition: what goes in, in front of which heading, and the heading that shows the page has it already. */
export const addedSections: Readonly<Record<string, { add: Section | RichText; before: RegExp; already: RegExp }>> = {
  "/outdoor-kitchens-connecticut/": { add: kitchens, before: /^why choose alpha hardscapes/i, already: /outdoor kitchens? in cheshire/i },
  "/masonry/": { add: masonry, before: /^explore our masonry services/i, already: /masonry (contractor in connecticut|near you)/i },
  "/blog/small-backyard-patio-ideas-connecticut/": { add: patioIdeas, before: /^sitting walls/i, already: /backyard patio ideas for connecticut homes/i },
};

/**
 * The page with its added section. Every other page comes back as it is, and so does one that has the section already, or
 * that has been rewritten and no longer has the heading it goes in front of.
 */
export function withAddedSections(page: Page): Page {
  const entry = Object.hasOwn(addedSections, page.path) ? addedSections[page.path] : undefined;
  if (!entry || page.sections.some((s) => headingsOf(s).some((h) => entry.already.test(h)))) return page;
  const { add, before } = entry;
  const at = page.sections.findIndex((s) => headingsOf(s).some((h) => before.test(h)));
  if (at < 0) return page;
  if (!Array.isArray(add)) return { ...page, sections: [...page.sections.slice(0, at), add, ...page.sections.slice(at)] };
  // An article is one long text: its new part goes inside it
  const atoms = page.sections[at].atoms.map((a) => {
    const i = a._type === "rt" ? (a.body as Block[]).findIndex((b) => before.test(headingOf(b))) : -1;
    return a._type === "rt" && i >= 0 ? { ...a, body: [...a.body.slice(0, i), ...add, ...a.body.slice(i)] } : a;
  });
  return { ...page, sections: page.sections.map((s, i) => (i === at ? { ...s, atoms } : s)) };
}
