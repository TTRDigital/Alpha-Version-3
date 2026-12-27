import type { RichText } from "@/lib/types";

/**
 * What the articles say about how far a fire has to be from the house, and how big it may be.
 *
 * We found no state distance: Connecticut's fire prevention code leaves out detached one- and two-family homes, and DEEP
 * says that towns may set distances. They differ, and some towns' rules aren't online. So the town's fire marshal comes
 * first, no number is called enough, and wood and gas are kept apart. Read in December 2026:
 * - Southington, 15 ft, and no burning within 100 ft of grassland or woodland: https://www.southingtonct.gov/departments/fire_department/outdoor_burning_information.php
 * - Branford, 20 ft (§ 154-3): https://ecode360.com/8892049
 * - Madison, 25 ft, and no permit up to 3 ft across and 2 ft high: https://www.madisonct.org/1536/Open-Burning-and-Outdoor-Recreational-Fi
 * - DEEP: https://portal.ct.gov/deep/air/open-burning/open-burning--campfires-bonfires-fire-pits-chimineas
 * - The code, 2022, sec. 1.1.1.2: https://portal.ct.gov/das/office-of-state-building-inspector/building-and-fire-code-adoption-process/documents
 *
 * Sanity may hold its own copy of an article and wins over the built-in one (content/legacy/site.data.ts), and both have the
 * old words. So these apply to the text of whatever a page reads (lib/content.ts). They match only the whole old passage, so
 * new wording from the Studio is left as it is. Once a passage is right in both copies, its entry can go.
 */
const WOOD =
  "Southington asks for at least 15 feet from any building, tree, fence or anything else that can burn, and no fire at all within 100 feet of woods or grassland. Branford requires 20 feet, including from the property line and from vehicles. Madison requires 25 feet. While you plan, leave at least 25 feet between a wood fire and your house, trees, fences, property line and anything else that can burn. Your town may want more, and near woods or grassland 25 feet can be far too close, so don't build a wood-burning pit or light a fire until you have your own town's answer.";
const GAS =
  "Never put any fire pit, wood or gas, under a roof, pergola or branches. A gas fire pit also needs at least the side and overhead clearances in its manual. Ask the fire marshal about gas too, because a town's rule can cover both.";

/** Old text → new text: a whole paragraph, or a whole run of it where the rest is bold or a link. */
export const fireDistances: Readonly<Record<string, string>> = {
  // /blog/fire-pit-on-paver-patio-connecticut/
  "Give it room. Manufacturers and town fire marshals typically want at least 10 to 15 feet between a wood fire and the house, fences, sheds and trees. Southington, for example, requires recreational fires to be at least 15 feet from any building, structure, tree or fence, with flames no higher than 3 feet and an adult watching the whole time. Check your own town, because the rules differ.":
    `Ask your town's fire marshal first, because the distance for a wood fire differs from town to town. ${WOOD} Keep the flames no higher than 3 feet above the pit, and have an adult watch the whole time. ${GAS}`,
  "About 3 feet across for a few people, and up to 6 feet across for a group of six or more. Decide how many people you want around the fire before we size the pit and the patio around it.":
    "About 3 feet across for a few people, and up to 6 feet across for a group of six or more. For a wood fire, ask your town's fire marshal about size first. In Madison, for one, the burning wood may be no more than 3 feet across and 2 feet high without a permit. Decide how many people you want around the fire before we size the pit and the patio around it.",
  "A pit suits smaller yards and lets everyone face each other. A fireplace throws more heat and blocks wind but needs more room and more construction. Our":
    "A gas pit suits smaller yards and lets everyone face each other. A wood pit needs open space on every side. A fireplace throws more heat and blocks wind but needs its own clearances and more construction. Our",

  // /blog/small-backyard-patio-ideas-connecticut/
  "A 10-foot diameter circle can accommodate a small wood-burning or gas fire pit and four chairs. Use permeable pavers with a compacted base for good drainage. Remember that local rules and insurance may regulate open fires in some towns; check municipal ordinances before choosing a wood-burning pit.":
    "A 10-foot diameter circle can accommodate a small gas fire pit and four chairs if the clearances in the pit's manual allow it. Use permeable pavers with a compacted base for good drainage. A wood fire needs open space well beyond that circle, so ask your town's fire marshal before choosing a wood-burning pit.",
  "For small concrete or paver patios that include a fire element, maintain a clear radius of at least 36 inches from combustible surfaces for small gas pits and 48 inches for wood-burning pits. Check local town rules and your homeowner insurance. If you want the look of a central fire feature without the fuss, choose a raised propane pit with an integrated burner ring. That gives instant heat with less cleanup.":
    `Many small yards don't have room for a wood fire, so ask your town's fire marshal before you plan one. ${WOOD} Have an adult watch the whole time. ${GAS} Check your homeowner insurance too. If you want the look of a central fire feature without the fuss, choose a raised propane pit with an integrated burner ring. That gives instant heat with less cleanup.`,

  // /uncategorized/fire-pit-vs-outdoor-fireplace-connecticut-guide/: the small-yard question, "Can I burn wood safely in a fire pit near my house?", and four lines that sent small yards to any fire pit
  "For small yards, a fire pit is usually better because it requires less dedicated foundation and can be placed closer to seating. An outdoor fireplace requires more clearance and a stable base but provides greater vertical presence and heat. If you are remodeling a small patio, coordinate the pit or fireplace with the patio plan to avoid costly rework later.":
    "For small yards, a gas fire pit is usually better because it needs less foundation than an outdoor fireplace and less open space than a wood fire, though the clearances in its manual and your town's rules still apply. A wood fire needs open space on every side, which many small yards don't have. An outdoor fireplace requires its own clearances and a stable base but provides greater vertical presence and heat. If you are remodeling a small patio, coordinate the pit or fireplace with the patio plan to avoid costly rework later.",
  "Yes, if you observe clearance rules, use seasoned hardwood, keep a spark screen or burner cover, and maintain a safe distance from eaves and combustible materials. Long-term safety also depends on proper venting and avoiding smoke accumulation in neighboring properties. If smoke is a concern, ask about a gas-burning option.":
    `Not close to it. Ask your town's fire marshal how far away a wood fire has to be. ${WOOD} Use seasoned hardwood and a spark screen, have an adult watch the fire until it is out, and never light one under eaves, a pergola or branches. Long-term safety also depends on proper venting and avoiding smoke accumulation in neighboring properties. If smoke is a concern, ask about a gas-burning option, which still needs the clearances in its manual and your town's rules.`,
  "Fire pits can fit compact patios; fireplaces need a dedicated hearth and clearance for the chimney.":
    "Gas fire pits can fit compact patios; wood fires need open space on every side; fireplaces need a dedicated hearth and clearance for the chimney.",
  "If you have under 200 square feet and want casual fire nights: choose a fire pit.": "If you have under 200 square feet and want casual fire nights: choose a gas fire pit.",
  "Small to medium yards, flexible placement": "Gas pit: small to medium yards. Wood pit: open space on every side. ",
  "comes down to yard size, budget, desired ambience, and local rules. A fire pit fits small, casual spaces and lower budgets. An outdoor fireplace costs more but creates a long-lasting architectural focal point that extends outdoor use into colder months. For accurate budgeting and code-compliant installation in Connecticut, work with a local":
    "comes down to yard size, budget, desired ambience, and local rules. A gas fire pit can fit a small, casual space, while a wood one needs open space on every side. An outdoor fireplace costs more but creates a long-lasting architectural focal point that extends outdoor use into colder months. For accurate budgeting and code-compliant installation in Connecticut, work with a local",
};

type Block = { _type: string; children?: { text?: string; marks?: string[] }[] };

/** The text with these passages corrected; every other one comes back as it is. */
export function withFireDistances(body: RichText): RichText {
  return (body as Block[]).map((b) => {
    if (!b.children) return b;
    // A paragraph in several runs becomes one plain run, so that a bold or linked first run doesn't spread to all of it
    const now = fireDistances[b.children.map((c) => c.text || "").join("").trim()];
    if (now && b.children.length > 1) return { ...b, children: [{ ...b.children[0], marks: [], text: now }] };
    // A run keeps its own spaces, and its bold or linked neighbors
    const children = b.children.map((c) => {
      const was = (c.text || "").trim();
      return fireDistances[was] ? { ...c, text: c.text!.replace(was, () => fireDistances[was]) } : c;
    });
    return { ...b, children };
  }) as RichText;
}
