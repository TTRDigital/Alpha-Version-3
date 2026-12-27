import type { RichText } from "@/lib/types";

/**
 * What the articles say about how far a fire has to be from the house, and how big it may be.
 *
 * We found no state distance: Connecticut's fire prevention code leaves out detached one- and two-family homes, and DEEP
 * says that towns may set distances. They differ, and some towns' rules aren't online. So the town's fire marshal comes
 * first, no number is called enough, and wood and gas are kept apart. Read in December 2026:
 * - Southington, 15 ft: https://www.southingtonct.gov/departments/fire_department/outdoor_burning_information.php
 * - Branford, 20 ft (§ 154-3): https://ecode360.com/8892049
 * - Madison, 25 ft, and no permit up to 3 ft across: https://www.madisonct.org/1536/Open-Burning-and-Outdoor-Recreational-Fi
 * - DEEP: https://portal.ct.gov/deep/air/open-burning/open-burning--campfires-bonfires-fire-pits-chimineas
 * - The code, 2022, sec. 1.1.1.2: https://portal.ct.gov/das/office-of-state-building-inspector/building-and-fire-code-adoption-process/documents
 *
 * Sanity may hold its own copy of an article and wins over the built-in one (content/legacy/site.data.ts), and both have the
 * old words. So these apply to the text of whatever a page reads (lib/content.ts). They match only a whole old paragraph, so
 * new wording from the Studio is left as it is. Once a paragraph is right in both copies, its entry can go.
 */
const WOOD =
  "Southington asks for at least 15 feet from any building, tree, fence or anything else that can burn. Branford requires 20, counted from the property line too, and Madison 25. While you plan, leave at least 25 feet clear on every side, and don't light a fire until you have your own town's answer.";
const GAS = "A gas fire pit needs at least the side and overhead clearances in its manual. Ask the fire marshal about gas too, because a town's rule can cover both.";

/** Old paragraph → new one. */
export const fireDistances: Readonly<Record<string, string>> = {
  // /blog/fire-pit-on-paver-patio-connecticut/
  "Give it room. Manufacturers and town fire marshals typically want at least 10 to 15 feet between a wood fire and the house, fences, sheds and trees. Southington, for example, requires recreational fires to be at least 15 feet from any building, structure, tree or fence, with flames no higher than 3 feet and an adult watching the whole time. Check your own town, because the rules differ.":
    `Ask your town's fire marshal first, because the distance for a wood fire differs from town to town. ${WOOD} Keep the flames no higher than 3 feet above the pit, and have an adult watch the whole time. ${GAS}`,
  "About 3 feet across for a few people, and up to 6 feet across for a group of six or more. Decide how many people you want around the fire before we size the pit and the patio around it.":
    "About 3 feet across for a few people, and up to 6 feet across for a group of six or more. For a wood fire, ask your town's fire marshal about size first. In Madison, for one, the burning wood may be no more than 3 feet across without a permit. Decide how many people you want around the fire before we size the pit and the patio around it.",

  // /blog/small-backyard-patio-ideas-connecticut/
  "A 10-foot diameter circle can accommodate a small wood-burning or gas fire pit and four chairs. Use permeable pavers with a compacted base for good drainage. Remember that local rules and insurance may regulate open fires in some towns; check municipal ordinances before choosing a wood-burning pit.":
    "A 10-foot diameter circle can accommodate a small fire pit and four chairs. Use permeable pavers with a compacted base for good drainage. A wood fire also needs open space well beyond that circle, so ask your town's fire marshal before choosing a wood-burning pit.",
  "For small concrete or paver patios that include a fire element, maintain a clear radius of at least 36 inches from combustible surfaces for small gas pits and 48 inches for wood-burning pits. Check local town rules and your homeowner insurance. If you want the look of a central fire feature without the fuss, choose a raised propane pit with an integrated burner ring. That gives instant heat with less cleanup.":
    `Many small yards don't have room for a wood fire, so ask your town's fire marshal before you plan one. ${WOOD} ${GAS} Check your homeowner insurance too. If you want the look of a central fire feature without the fuss, choose a raised propane pit with an integrated burner ring. That gives instant heat with less cleanup.`,

  // /uncategorized/fire-pit-vs-outdoor-fireplace-connecticut-guide/: the small-yard question, then "Can I burn wood safely in a fire pit near my house?"
  "For small yards, a fire pit is usually better because it requires less dedicated foundation and can be placed closer to seating. An outdoor fireplace requires more clearance and a stable base but provides greater vertical presence and heat. If you are remodeling a small patio, coordinate the pit or fireplace with the patio plan to avoid costly rework later.":
    "For small yards, a gas fire pit is usually better because it requires less dedicated foundation and can be placed closer to seating. A wood fire needs open space on every side, which many small yards don't have. An outdoor fireplace requires its own clearances and a stable base but provides greater vertical presence and heat. If you are remodeling a small patio, coordinate the pit or fireplace with the patio plan to avoid costly rework later.",
  "Yes, if you observe clearance rules, use seasoned hardwood, keep a spark screen or burner cover, and maintain a safe distance from eaves and combustible materials. Long-term safety also depends on proper venting and avoiding smoke accumulation in neighboring properties. If smoke is a concern, ask about a gas-burning option.":
    `Not close to it. Ask your town's fire marshal how far away a wood fire has to be. ${WOOD} Use seasoned hardwood and a spark screen, and never light a fire under eaves, a pergola or branches. Long-term safety also depends on proper venting and avoiding smoke accumulation in neighboring properties. If smoke is a concern, ask about a gas-burning option.`,
};

type Block = { _type: string; children?: { text?: string }[] };

/** The text with these paragraphs corrected; every other one comes back as it is. */
export function withFireDistances(body: RichText): RichText {
  return (body as Block[]).map((b) => {
    const now = fireDistances[(b.children || []).map((c) => c.text || "").join("").trim()];
    return now ? { ...b, children: [{ ...b.children![0], text: now }] } : b;
  }) as RichText;
}
