import type { Page, RichText } from "@/lib/types";

/**
 * Corrections to the older articles: notes to a writer that visitors could read, broken links, cut sentences, reports
 * from online forums that read like local jobs, and tables that the move from WordPress ran together into one line.
 *
 * Sanity may hold its own copy of an article and wins over the built-in one (content/legacy/site.data.ts), and both have
 * these lines. So the corrections apply to whatever a page reads (withoutEmail in lib/content.ts). They match only the
 * exact old text, so new wording from the Studio is left as it is. Once a line is right in both copies, its entry can go.
 */

/** Text in a paragraph or heading → what stands there instead. "[words](address)" is a link; "" takes the text out, and the paragraph too if nothing is left. */
type Fix = readonly [was: string, now: string];
/** The header row, then one row per line, from the WordPress articles. It replaces the paragraph that holds the same cells run together. A cell whose words change is a Fix. */
type Table = readonly (readonly (string | Fix)[])[];

const GUIDE = "/blog/hardscaping-pavers-contractor-complete-guide-to-planning-installation-and-maintenance/";

export const articleFixes: Readonly<Record<string, { text?: readonly Fix[]; tables?: readonly Table[] }>> = {
  "/uncategorized/hardscape-upgrades-before-fall/": {
    text: [
      [" a href=”https://www.ncdc.noaa.gov/cdo-web/datasets”NOAA Climate Data/a", " ([NOAA Climate Data](https://www.ncdc.noaa.gov/cdo-web/datasets))"],
      [" a href=”https://www.epa.gov/nps”EPA Nonpoint Source Pollution/a", " ([EPA: Nonpoint Source Pollution](https://www.epa.gov/nps))"],
      [" a href=”https://www.icpi.org”ICPI/a", " ([ICPI](https://www.icpi.org/))"],
      ["see our material guide at a “Best Patio Materials in Connecticut/", "see our guide to the [best patio materials in Connecticut](/blog/best-patio-materials-connecticut/)."],
      ["Local examples and internal resources", "Local examples and related guides"],
      ["/for similar scopes and budgets", " for similar scopes and budgets"],
    ],
    tables: [
      [
        ["Project", "Common CT cost range", "Typical timeline", "Seasonal urgency"],
        ["Paver patio (per sq ft)", "$15 to $45", "1 to 5 days for 200 to 600 sq ft", "High"],
        ["French drain", "$1,000 to $6,000", "1 to 4 days", "High"],
        ["Masonry seating wall", "$2,000 to $8,000", "2 to 7 days", "Medium-High"],
        ["Fire pit (installed)", "$1,200 to $6,000", "1 to 3 days", "Medium"],
        ["Outdoor lighting", "$500 to $3,000", "1 to 3 days", "Medium"],
      ],
      [
        ["Task", "DIY suitability", "Why hire a pro"],
        ["Applying sealer", "Good", "Large areas or tricky drainage may need professional prep"],
        ["Small kit fire pit", "Possible", "Gas hookups and masonry finishes benefit from licensed trades"],
        ["Paver patio with heavy use", "Poor", "Proper base compaction and edge restraint are technical"],
        ["French drain installation", "Poor", "Incorrect slope or outlet selection can worsen drainage"],
      ],
    ],
  },

  "/uncategorized/how-long-does-a-paver-patio-last/": {
    text: [
      ["Connecticuts seasonal pattern", "Connecticut’s seasonal pattern"],
      ["Three real homeowner concerns aggregated from community sources", "Three concerns homeowners raise in online forums"],
      ["Installation trophy checklist to maximize a paver patio lifespan", "Installation checklist for a longer-lasting paver patio"],
      ["Our site planning and cost pages show", "Our planning and cost pages show"],
      ["Practical local SEO and resale considerations", "Curb appeal and resale value"],
    ],
    tables: [
      [
        ["Material", "Expected lifespan (CT conditions)", "Typical maintenance tasks", "Installed cost per sq ft (typical CT range)"],
        ["Concrete pavers", "20 to 30+ years", "Joint re-sanding, occasional reseal, replace individual pavers", "$10 to $25"],
        ["Natural stone (bluestone/flagstone)", "40+ years when bedded correctly", "Reseal every 2 to 5 years, reset slabs if settling occurs", "$20 to $80+"],
        ["Poured concrete", "25 to 50 years (site-dependent)", "Crack repair, reseal, replace sections as needed", "$8 to $20"],
      ],
    ],
  },

  "/uncategorized/paver-patio-vs-natural-stone-patio-connecticut/": {
    text: [
      ["Cost reality: real numbers from local quotes and industry data", "Cost reality: typical ranges and what homeowners report"],
      ["Local project quotes and industry averages put Connecticut pricing into context. ", ""],
      ["Our sites cost guide lists", `Our [hardscaping guide](${GUIDE}) lists`],
      [" (Patio installation cost guide)", ""],
      ["maintenance, and real homeowner experiences so", "maintenance, and what homeowners report online so"],
      ["What homeowners actually say: three Reddit-sourced insights", "What homeowners say on Reddit: three points to consider"],
      ["Community discussions highlight recurring practical points you will see on the job:", "These points come from people posting online, not from our own projects:"],
      ["Common site-specific warnings surfaced by homeowners", "Common warnings homeowners share online"],
      ["a stonemasons involvement", "a stonemason’s involvement"],
      // A price "in the mid-hundreds per square foot" contradicts every other price on the site; what was meant isn't known
      ["Regional ranges vary with material and site complexity. Industry and local guides show a broad range: basic paver patios can fall in the mid-hundreds per square foot installed, while premium stone may be double or more.", "Regional ranges vary with material and site complexity."],
      ["Get Your Free Patio Estimate", "[Get Your Free Patio Estimate](/)"],
    ],
  },

  "/uncategorized/fire-pit-vs-outdoor-fireplace-connecticut-guide/": {
    text: [
      ["require at least specific clearances", "require specific clearances"],
      ["Internal resources: ", "Related guides: "],
    ],
    tables: [
      [
        ["Feature", "Fire Pit", "Outdoor Fireplace"],
        ["Typical cost range (installed)", "$400 to $4,000 (portable to masonry bowl).", "$4,000 to $20,000 (masonry, built-in)."],
        // The same words as in content/fire-distances.ts, which corrects the old cell only while it is still part of a paragraph
        ["Space required", ["Small to medium yards, flexible placement", "Gas pit: small to medium yards. Wood pit: open space on every side."], "Medium to large yards; requires a stable hearth and clearance"],
        ["Warmth and wind protection", "Lower radiant heat; exposed to wind", "Higher radiant heat; better wind blocking and viewing height"],
        ["Design and resale value", "Casual, social; good ROI for informal spaces", "Architectural focal point; strong curb and property value appeal"],
        ["Permit and code", "Often allowed with setback rules; check local burn ordinances", "May require masonry code compliance, chimney flue sizing, and permits—check local building department and NFPA guidance"],
      ],
    ],
  },

  "/uncategorized/patio-around-outdoor-kitchen-ct/": {
    tables: [
      [
        ["Approach", "Pros", "Cons"],
        ["DIY", "Lower cost for small patios; control over materials", "Requires time and skill; risk of improper base and drainage"],
        ["Hybrid", "Owner saves on surfacing while pros handle gas and electric", "Requires careful coordination and clear handoff to trades"],
        ["Full contractor", "Single point of responsibility, permits and inspections handled", "Higher cost; rely on contractor vetting and clear contract"],
      ],
    ],
  },

  "/blog/natural-stone-vs-wall-block/": {
    text: [
      ["Cost signal:", "Cost:"],
      ["On one local guide the typical retaining wall cost range is listed as ", `Our [hardscaping guide](${GUIDE}) lists a typical retaining wall cost range of `],
      ["This quick table explains", "This quick list explains"],
      ["The site guide we reviewed notes that simple installs take days, while larger projects", "Larger projects"],
      ["The same site guide recommends prioritizing base and drainage above finish materials for long life.", "Prioritize base and drainage above finish materials for long life."],
      ["A site resource on the same site notes that permits depend on municipality and on heights that exceed local limits.", "Permits depend on your municipality and on whether the wall exceeds local height limits."],
      ["A local guide recommends asking contractors to confirm permit requirements in your town.", "Ask contractors to confirm permit requirements in your town."],
      ["see a linked checklist on questions", "see our checklist of questions"],
      ["retaining wall prices on the site fall", "retaining wall prices fall"],
      ["Useful resources and internal references", "Useful resources"],
      ["the site maintains a dedicated page on retaining walls that covers", "our page on retaining walls covers"],
      ["see the page about walkway and patio masonry", "see our page about walkway and patio masonry"],
    ],
  },

  "/blog/patio-and-walkway-maintenance-checklist/": {
    text: [
      ["check for new seating or subgrade soft spots", "check for new settling or subgrade soft spots"],
      ["Contractors on our site note that simple preventive steps", "Simple preventive steps"],
      ["Our site guidance on safe de-icing", "Our guidance on safe de-icing"],
      ["Local project examples on the site show small repairs in the low thousands", "Small repairs can run in the low thousands"],
      ["Useful further reading and internal resources", "Further reading"],
    ],
  },

  "/blog/best-patio-materials-connecticut/": {
    text: [
      ["see the Walkway & Patio Connecticut service page Walkway & Patio Connecticut", "see our [Walkway & Patio Connecticut](/walkway-patio-connecticut/) page"],
      ["our Walkway & Patio Connecticut page includes regional projects and design notes Walkway & Patio Connecticut", "our [Walkway & Patio Connecticut](/walkway-patio-connecticut/) page includes regional projects and design notes"],
      ["explore our Walkway & Patio Connecticut page for local projects and examples Walkway & Patio Connecticut", "explore our [Walkway & Patio Connecticut](/walkway-patio-connecticut/) page for local projects and examples"],
      ["so you can make a confident mid-funnel decision", "so you can choose with confidence"],
      ["The site ‘Hardscaping & Pavers: Planning, Installation, and Long-Term Maintenance’ on this site already covers base work in detail ", "For base work in detail, see our "],
      ["Drainage and foundations: real homeowner concerns from the field", "Drainage and foundations: what homeowners ask online"],
      ["Local homeowners often discover", "Homeowners often discover"],
      ["The sites existing project estimates provide a useful regional frame: ", "The price ranges in our hardscaping guide are a useful starting point: "],
      ["(Alpha Hardscapes project estimates)", "(Hardscaping & Pavers guide)"],
      // The old address goes to a planning article, not to the repairs page the sentence names
      ["Patio maintenance and repairs", "[Patio maintenance and repairs](/repairs-maintenance-connecticut/)"],
    ],
  },

  "/blog/small-backyard-patio-ideas-connecticut/": {
    text: [
      [" pillar page.", " page."],
      ["Our site already explains installation fundamentals in the Complete Hardscaping Guide, which is useful", "Our Complete Hardscaping Guide explains installation fundamentals, which is useful"],
      ["A freestanding patio that one user planned was about ", "A freestanding patio that one homeowner described online was about "],
      ["note a common Reddit pain point: needles", "note a problem homeowners mention on Reddit: needles"],
      ["Common problems Connecticut homeowners report and how to avoid them", "Common problems homeowners report online and how to avoid them"],
    ],
    tables: [
      [
        ["Feature", "Bistro Patio", "Built-in Seating + Fire Pit"],
        ["Typical footprint", "6 x 8 ft", "10 to 12 ft diameter"],
        ["Approximate cost", "$1,200 to $4,000", "$6,000 to $20,000 depending on stone and pit type"],
        ["Maintenance", "Low", "Moderate, especially with wood-burning pits"],
        ["Best for", "Small yards, side yards, quick installation", "Primary entertaining space, year-round use with proper fuel"],
      ],
    ],
  },

  "/blog/prepare-patio-for-winter-connecticut/": {
    text: [
      ["Sources for deicer performance and impact include university extension services and industry manufacturer guidance.", "For deicer performance and impact, check the guidance from university extension services and manufacturers."],
      ["This section focuses on how to winterize paver patio and how to perform effective walkway winter prep CT. Follow the timeline below for the best results.", "Follow the timeline below to winterize your paver patio and walkways."],
    ],
    tables: [
      [
        ["Deicer", "Effective temperature range", "Impact on pavers and mortar", "When to use"],
        ["Rock salt (sodium chloride)", "Down to about 20 degrees F", "Can cause long-term surface etching and joint erosion on natural stone and some pavers", "Only on concrete surfaces away from plants; avoid on decorative pavers"],
        ["Calcium chloride", "Down to about -25 degrees F", "Effective but can leach lime from concrete; use sparingly on pavers", "For extreme ice when alternatives are not available"],
        ["Magnesium chloride", "Down to about -13 degrees F", "Less corrosive than sodium chloride; milder on pavers when used in low concentrations", "Preferred for paver patios and walkways when needed"],
        ["Sand or grit", "N/A", "Does not melt ice; adds traction and does not chemically damage pavers", "Best for traction without chemical exposure"],
      ],
      [
        ["Task", "DIY feasibility", "When to hire"],
        ["Sweeping and adding joint sand", "High", "Hire if joints are extensively washed out or base is weak"],
        ["Cleaning and sealing", "Moderate", "Hire for large patios to ensure correct sealer and application"],
        ["Re-leveling sunken sections", "Low to moderate", "Hire for extensive resetting and base repairs"],
        ["Drainage and regrading", "Low", "Hire for complex drainage or near foundations"],
      ],
    ],
  },

  [GUIDE]: {
    text: [["How a properly installed paver system works (mechanism)", "How a properly installed paver system works"]],
  },

  "/blog/outdoor-kitchen-cost-connecticut/": {
    text: [
      ["Some homeowners achieved similar scope for less when they provided", "Some homeowners report a similar scope for less when they provided"],
      ["start with the site estimate at a Walkway & Patio Connecticut project page and then use", "start with our [Walkway & Patio Connecticut](/walkway-patio-connecticut/) page and then use"],
      ["Some users repeatedly warned that utility stub costs are often underquoted.", "Some homeowners online warn that utility stub costs are often underquoted."],
      ["The site’s existing guide to pavers lists", "Our guide to pavers lists"],
      ["Use those local paver benchmarks when estimating", "Use those ranges when estimating"],
      ["These are drawn from local project threads and Alpha Hardscapes best practices:", "These are drawn from online homeowner discussions and Alpha Hardscapes best practices:"],
      ["Common contractor questions from real owners (use these when you vet)", "Questions to ask a contractor before you hire"],
    ],
    tables: [
      [
        ["Approach", "Pros", "Cons"],
        ["DIY", "Lowest cost; control over materials; good for small projects", "Requires time, skill, permits and tool rental; risk of poor drainage or frost damage"],
        ["Hybrid (owner does patio, pro does utilities and build)", "Balance of cost savings and specialist work for critical systems", "Requires coordination; owner still responsible for correct base and compaction"],
        ["Full contractor", "Single point of responsibility, permits and inspections handled", "Highest cost; must vet contractor carefully to avoid long delays or cost creep"],
      ],
    ],
  },

  "/blog/patio-installation-cost-connecticut-cost-guide/": {
    text: [
      ["Some homeowner quotes ranged from about", "Quotes that homeowners reported ranged from about"],
      ["Connecticut ranges, and a contractor checklist so", "Connecticut ranges and share a contractor checklist so"],
      ["Several threads in communities flagged", "Several online forum threads flagged"],
      ["This matched local contractor averages of $20and up", "This matched contractor averages of $20 and up"],
      ["used second\nquality pavers", "used second-quality pavers"],
      ["Sample budgets and three real-world case studies", "Three sample budgets from online forums"],
      ["These condensed case studies are drawn directly from community reports so you can match expectations to outcomes.", "These examples come from homeowners posting on online forums. They are not Alpha Hardscapes projects or prices."],
      ["One Connecticut poster asked", "One Connecticut homeowner on a forum asked"],
      ["$15k\n udget;", "$15k budget;"],
    ],
  },

  "/blog/backyard-remodel-ideas-connecticut/": {
    text: [
      ["One homeowner described needing better drainage", "On online forums, one homeowner described needing better drainage"],
      ["A third user planned", "A third planned"],
      ["One homeowner noted using", "One homeowner online noted using"],
      [" Use the sample budget table above to choose the package that matches your goals.", ""],
      ["Use the budget packages and comparison tables above", "Use the comparison table above"],
    ],
    tables: [
      [
        ["Project type", "DIY feasible?", "Why hire a pro"],
        ["Small paver patio, flat site", "Yes", "Cost savings; skill with base prep still required"],
        ["Retaining wall over 2 feet", "No", "Requires engineering, drainage, and proper compaction"],
        ["Outdoor kitchen with gas and plumbing", "No", "Code compliance and safe utility connections"],
      ],
    ],
  },

  "/blog/pool-patio-materials-connecticut/": {
    text: [
      // The WordPress article had no table under this heading either
      ["Quick comparison table: pavers, stone, concrete", ""],
      ["What local homeowners actually complain about", "What homeowners complain about online"],
      ["Real user discussions show patterns you should not ignore.", "Online discussions show patterns you should not ignore. These reports come from homeowners on forums, not from our own projects."],
      ["A third user described", "A third described"],
      ["In one case study, a homeowner used", "In one online report, a homeowner used"],
      ["One homeowner with roughly 660 square feet reported", "One homeowner online with roughly 660 square feet reported"],
    ],
  },
};

type Span = { _type: string; _key?: string; text?: string; marks?: string[] };
type Block = { _type: string; _key?: string; children?: Span[]; markDefs?: { _type: string; _key: string; href?: string }[] };

const textOf = (b: Block) => (b.children || []).map((c) => c.text || "").join("");
const cell = (c: string | Fix, i: 0 | 1) => (typeof c === "string" ? c : c[i]);
const squash = (s: string) => s.replace(/\s+/g, "");

/** `b` with the first `was` in its text replaced. Words around it keep their bold and links; so do the new words when `was` lies in one span. */
function replaceText(b: Block, [was, now]: Fix): Block {
  const at = textOf(b).indexOf(was);
  if (at < 0) return b;
  const end = at + was.length;
  const before: Span[] = [], inside: Span[] = [], after: Span[] = [];
  let start = 0;
  for (const c of b.children || []) {
    const text = c.text || "", stop = start + text.length;
    if (start < at) before.push({ ...c, text: text.slice(0, at - start) });
    if (start < end && stop > at) inside.push(c);
    if (stop > end) after.push({ ...c, _key: start < at ? `${c._key}-after` : c._key, text: text.slice(Math.max(0, end - start)) });
    start = stop;
  }
  const defs = b.markDefs || [];
  const marks = inside.length === 1 ? inside[0].marks || [] : [];
  const style = marks.filter((m) => !defs.some((d) => d._key === m));
  const links: NonNullable<Block["markDefs"]> = [];
  // Splitting on "[words](address)" gives plain text, words, address, plain text…
  const parts = now.split(/\[([^\]]+)\]\(([^)]+)\)/);
  const fresh = parts.flatMap((text, i): Span[] => {
    const _key = `${inside[0]._key}-${i}`;
    if (i % 3 === 2 || !text) return [];
    if (i % 3 === 0) return [{ _type: "span", _key, text, marks }];
    links.push({ _type: "link", _key: `${_key}-link`, href: parts[i + 1] });
    return [{ _type: "span", _key, text, marks: [...style, `${_key}-link`] }];
  });
  const children = [...before, ...fresh, ...after];
  return { ...b, children, markDefs: [...defs, ...links].filter((d) => children.some((c) => c.marks?.includes(d._key))) };
}

/** The page with its corrections; a page without any comes back as it is. */
export function withArticleFixes(page: Page): Page {
  const fixes = Object.hasOwn(articleFixes, page.path) ? articleFixes[page.path] : undefined;
  if (!fixes) return page;
  const fix = (raw: Block): unknown[] => {
    if (raw._type !== "block" || !raw.children) return [raw];
    const cells = squash(textOf(raw));
    const table = fixes.tables?.find((rows) => squash(rows.flatMap((row) => row.map((c) => cell(c, 0))).join("")) === cells);
    if (table) return [{ _type: "table", _key: raw._key, rows: table.map((row, i) => ({ _key: `${raw._key}-${i}`, cells: row.map((c) => cell(c, 1)) })) }];
    // An invisible character stands where some apostrophes were
    const clean = { ...raw, children: raw.children.map((c) => (c.text ? { ...c, text: c.text.replaceAll("\u0019", "") } : c)) };
    const done = (fixes.text || []).reduce(replaceText, clean);
    return textOf(done).trim() ? [done] : [];
  };
  const body = (b: RichText) => (b as unknown as Block[]).flatMap(fix) as unknown as RichText;
  return { ...page, sections: page.sections.map((s) => ({ ...s, atoms: s.atoms.map((a) => (a._type === "rt" ? { ...a, body: body(a.body) } : a)) })) };
}
