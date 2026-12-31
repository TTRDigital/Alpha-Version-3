import type { Atom, RichText } from "@/lib/types";

/**
 * Safer words for advice that could hurt someone who follows it: a pergola or roof over a grill, digging with no call to 811,
 * smoke from a chimney, stone dust, sealer fumes, hot ash and pools.
 *
 * Sanity may hold its own copy of a page and wins over the built-in one (content/legacy/site.data.ts), and both have the old
 * words. So these apply to whatever a page reads (withoutEmail in lib/content.ts). They match only the exact old text, so new
 * wording from the Studio is left as it is. Once a text is right in both copies, its entry can go.
 *
 * Sources, read in December 2026:
 * - Grills: https://www.cpsc.gov/s3fs-public/GasGrill_factsheet_2013.pdf (10 ft, gas; no porch or carport), https://www.usfa.fema.gov/prevention/outdoor-fires/. Roofs: Lynx, Twin Eagles, Alfresco and
 *   Blaze allow a built-in grill under a roof that can burn only with an exhaust hood; the makers' manuals differ, so the manual decides
 * - Digging: https://portal.ct.gov/PURA/Gas-Pipeline-Safety/Call-Before-You-Dig/CBYD-Clearinghouse-and-Homeowners, https://cbyd.com/homeowner/faq (the day of the call doesn't count; mark the area in white first)
 * - Wall permits: 2022 Connecticut State Building Code, 105.2 item 4, and R105.2 item 3 for homes (no permit up to 3 ft, unless the wall holds a surcharge). A new edition is due: check it then.
 * - Pools: 2020 National Electrical Code, 680.26(B)(2). A temporary barrier during the work: R326.6.5, as quoted in Trumbull's pool packet
 * - Carbon monoxide: https://www.epa.gov/burnwise/burn-wise-installation-and-maintenance, https://www.cpsc.gov/s3fs-public/464-Invisible_Killer_082022_0.pdf, https://portal.ct.gov/dph/environmental-health/environmental-and-occupational-health-assessment/carbon-monoxide (symptoms)
 * - Pressure washers: https://www.cdc.gov/natural-disasters/safety/pressure-washer-safety.html. Stone dust: https://www.osha.gov/sites/default/files/publications/OSHA_FS-3631.pdf
 * - Ash: https://portal.ct.gov/das/press-room/press-releases/2025/fire-safe-ct-ash-disposal
 * - Wood fires: https://www.southingtonct.gov/departments/fire_department/outdoor_burning_information.php, https://ecode360.com/8892049 (Branford),
 *   https://www.madisonct.org/1536/Open-Burning-and-Outdoor-Recreational-Fi
 */
type Fix = readonly [was: string, now: string];
/** The old words stay, and these follow them. */
const add = (was: string, more: string): Fix => [was, `${was} ${more}`];

const CALL_811 = "Mark the area in white, then call 811 at least two full working days before you dig, not counting the day you call. It’s free. Wait until every utility has marked its lines or said it has none there, and dig only by hand near the marks. Lines you own yourself, such as one to a pool or shed, may not get marked, so have a private locator find those.";

export const saferAdvice: Readonly<Record<string, readonly Fix[]>> = {
  "/uncategorized/patio-around-outdoor-kitchen-ct/": [
    ["Use pergolas, roofs, or strategically placed plantings to reduce sun and wind on cooking surfaces.",
      "Use a pergola, roof or plantings to shelter the seating, not the grill. Never put a grill or oven under a wood pergola, eaves, branches, or a porch or carport roof that wasn’t built for cooking. A covered kitchen has to be designed as one: a built-in grill or oven whose manual allows a roof, the exhaust hood and clearances the manual calls for, and your town building department’s approval."],
    ["A single cooking wall parallel to the house. Best where tight footprints or utility access along the house simplify gas and electric runs.",
      "A single cooking wall, set well away from the house. The U.S. Consumer Product Safety Commission says to use a gas grill at least 10 feet from your house or any building. Go closer only if the grill’s manual and your town’s building department both allow it."],
    ["Finally, a modest roof or pergola increases season length", "Finally, a modest roof or pergola over the seating, not the grill, increases season length"],
    ["Locate the oven where smoke does not blow toward living spaces and confirm roof and pergola clearances if you site the oven near overhead structures.",
      "Locate the oven where smoke does not blow toward living spaces, with at least the clearances in its manual on every side, above it and around its chimney, and never under a wood pergola, eaves or branches. Put it under a roof only if the oven’s manual and your town’s building department both allow it."],
  ],

  "/blog/backyard-remodel-ideas-connecticut/": [
    ["Put the cooking wall on the sheltered side of the home, extend", "Put the cooking wall out of the wind but well away from the house, eaves and branches, extend"],
    // The towns' rules, shorter than in the fire pit articles (content/fire-distances.ts)
    ["Combine a gas or wood-burning fire pit with a built-in bench set into a small retaining wall for wind protection and acoustic buffering.",
      "Combine a gas or wood-burning fire pit with a built-in masonry bench set into a small retaining wall for wind protection and acoustic buffering. Before you build a wood-burning pit, get your town fire marshal’s OK on the plan, because the rules differ from town to town. Madison requires 25 feet from any building and anything else that can burn, Branford counts from the property line too, and Southington allows no fire within 100 feet of woods or grassland. For a wood fire, plan on at least 25 feet on every side unless the marshal says less is enough, and far more near woods or grassland. Don’t light a fire in wind, or when the state rates the forest fire danger high or worse. Never put any fire pit, wood or gas, under a roof, pergola or branches. A gas fire pit also needs at least the side and overhead clearances in its manual."],
    add("step down to a masonry patio that holds the grill, bar, and a conversation area.", "Keep the grill at least 10 feet from the house, unless its manual and your town’s building department both allow less, and well clear of the deck and its railings."),
    ["Mark utilities before digging.", "Whoever digs should call 811 at least two full working days before, not counting the day of the call, and wait until every utility has marked its lines or said it has none there."],
    add("Yes, if the site is flat and the scope is small.", CALL_811),
  ],

  "/blog/outdoor-kitchen-cost-connecticut/": [
    add("A pergola or covered roof will add structural footings, framing and potentially roofing tie‑in work.",
      "Never put a grill or pizza oven under a wood pergola. Cooking under a roof takes a built-in grill or oven whose manual allows it, the exhaust hood and clearances the manual calls for, and your town building department’s approval, so ask for those in the bid."),
  ],

  "/blog/patio-installation-cost-connecticut-cost-guide/": [
    ["If you DIY, account for:",
      "If you DIY, contact Call Before You Dig first, at 811 or cbyd.com, at least two full working days before you dig, not counting the day you call, and no more than 30 days ahead. It’s free. Connecticut requires it before digging with power equipment, and you should do it before hand digging too. Mark the area in white before you call, wait until every utility has marked its lines or said it has none there, and dig only by hand near the marks. Lines you own yourself, such as one to a pool or shed, may not get marked, so have a private locator find those. Then account for:"],
    add("Cutting tools and a masonry blade for irregular edges.",
      "Rent a saw made for wet cutting and use it outdoors with the water running, because dry cutting throws silica dust that can permanently damage your lungs. Plug an electric one into a GFCI outlet, and never run water on a saw that isn’t built for it. Wear eye and hearing protection and an N95 or better mask, and keep others away."),
    add("Yes, if you have time and comfort with grading, compaction and cutting pavers.", CALL_811),
  ],
  "/uncategorized/paver-patio-vs-natural-stone-patio-connecticut/": [add("DIY is feasible for small, level projects if you have excavation, compaction, and stone-setting experience.", CALL_811)],
  "/blog/hardscaping-pavers-contractor-complete-guide-to-planning-installation-and-maintenance/": [add("DIY works for small, level projects if you have experience in grading and compaction.", CALL_811)],
  "/blog/hardscaping-pavers-planning-your-outdoor-space/": [add("This can save money but requires careful planning and execution.", CALL_811)],

  "/blog/leaning-retaining-wall-repair-or-rebuild-connecticut/": [
    ["A quick test: stand at one end and sight down the face.", "A quick test, only if the wall isn’t bulging, shedding blocks or visibly moving: stand well back from one end and sight along the face."],
    ["Under the building code Connecticut follows, a retaining wall generally needs a building permit once it is over 4 feet tall, measured from the bottom of the footing to the top of the wall, and a wall of any height needs one if it holds up extra load, called a surcharge, such as a driveway, a building or a slope rising behind it.",
      "Under Connecticut’s building code, a retaining wall needs a building permit once it is over 3 feet tall, measured from the finished ground at the bottom of the wall to the finished ground at the top. A wall of any height needs one if it holds up extra load, called a surcharge, such as a driveway or a building. A slope rising behind the wall can count too, so ask."],
    ["Keep people and cars off the low side until someone has looked at it.",
      "Keep people and cars away from the wall, both on the ground above it and on the low side, until an engineer or an experienced contractor has looked at it in person and said it’s safe. If you can see it move, or blocks or soil are falling right now, stay clear and call 911. If it holds up a building or a road, call your town’s building department right away."],
    ["send us a few photos or ask for a visit.", "send us a few photos taken from well back, or ask for a visit."],
  ],

  "/chimney-installation-and-repair-connecticut/": [
    ["Signs include cracked bricks, loose mortar, water leaks, or smoke drafting issues.",
      "Signs include cracked bricks, loose mortar, water leaks, or smoke coming back into the room. If the flue is cracked, or smoke comes back even with the damper fully open, stop using the fireplace and anything else that vents through that chimney, such as a furnace or water heater, until a chimney professional has inspected it and any problem is fixed, because carbon monoxide can get into the house. Have working carbon monoxide alarms on every level and outside bedrooms. If one sounds, or anyone gets a headache or feels dizzy or sick while a fire, furnace or boiler is running, get everyone outside, call 911 from there and stay out until the fire department says it’s safe."],
  ],

  "/blog/prepare-patio-for-winter-connecticut/": [
    add("Power-wash the surface to remove dirt, organic growth, and old sand.",
      "Never point the spray at yourself or anyone else, and keep children away. Get medical care right away for any spray wound, even a small one. Use a gas-powered washer only outdoors, at least 20 feet from windows, doors and vents, and plug an electric one into a GFCI outlet."),
    add("A solvent-based or blended sealer stabilizes joint sand, reduces water penetration, and makes it easier to clear snow without lifting grains.",
      "Solvent-based sealer and its vapor catch fire easily. Before you open it, put out every fire and grill, turn off any heater or pilot light nearby, and shut the windows and doors of the house. Don’t smoke or light anything until it is fully dry. Don’t breathe the vapor: wear the respirator the label calls for, and keep children and pets away."),
  ],

  "/blog/pool-patio-materials-connecticut/": [
    ["Confirm local setbacks and whether any pool-related site work requires a permit.",
      "Ask your town’s building department about setbacks, permits, the safety barrier and electrical bonding before any work around a pool, even if you’re only replacing the patio. Bonding protects swimmers from electric shock. For a permanent pool, the electrical code calls for it in the ground or paving out to 3 feet from the pool’s inside walls. Have a licensed electrician check or install it before any pavers, stone or concrete go down, and ask the town when it has to be inspected. Keep the pool fenced off the whole time the work is going on."],
  ],

  "/blog/fire-pit-on-paver-patio-connecticut/": [
    ["Move it now and then so one spot does not take all the heat, and sweep up ash before rain turns it into a stain.",
      "Put the fire all the way out before you leave it. Let the bowl cool completely, then move it now and then so one spot does not take all the heat. Clear the ash before rain turns it into a stain, but treat it as hot even days later: put it in a metal can, soak it with water there, close the lid tightly and keep the can outdoors, at least 10 feet from any building, deck or anything else that can burn. Let it sit there for several days before it goes in the trash."],
  ],

  "/uncategorized/hardscape-upgrades-before-fall/": [
    ["Run conduit now for future lighting or outdoor kitchen power to avoid disrupting finished surfaces later.",
      "Have a licensed electrician run conduit now for future lighting or outdoor kitchen power, with your town’s permit and inspection, to avoid disrupting finished surfaces later. Whoever digs should call 811 at least two full working days before, not counting the day of the call, and wait until every utility has marked its lines or said it has none there."],
    ["Gas hookups and masonry finishes benefit from licensed trades",
      "Leave gas hookups to a contractor licensed for gas piping, with your town’s permit and inspection. For a wood pit, ask your town’s fire marshal first whether you may have one and where. Masonry finishes also benefit from a pro."],
  ],
  "/blog/small-backyard-patio-ideas-connecticut/": [
    ["Moderate, especially with wood-burning pits", "Moderate, more with a wood-burning pit, which needs open space well beyond this footprint"],
  ],
};

type Span = { _type: string; _key?: string; text?: string; marks?: string[] };
type Block = { _type: string; children?: Span[]; rows?: { cells?: string[] }[] };

/** `text` with the old words replaced, once; a text that already has the new words stays as it is. */
const reword = (text: string, fixes: readonly Fix[]) => fixes.reduce((t, [was, now]) => (t.includes(now) ? t : t.replace(was, () => now)), text);

function fixBlock(b: Block, fixes: readonly Fix[]): Block {
  if (b.rows) return { ...b, rows: b.rows.map((r) => ({ ...r, cells: r.cells?.map((c) => reword(c, fixes)) })) };
  if (!b.children) return b;
  const children = b.children.map((c) => (c.text ? { ...c, text: reword(c.text, fixes) } : c));
  const whole = children.map((c) => c.text || "").join("");
  // Bold or a link inside the old words splits them over several runs: then the paragraph becomes one plain run
  const now = reword(whole, fixes);
  return { ...b, children: now === whole ? children : [{ ...children[0], marks: [], text: now }] };
}

/** A page's texts, tables and FAQ answers with these passages corrected; every other one comes back as it is. */
export function withSaferAdvice(path: string, atoms: Atom[]): Atom[] {
  const fixes = Object.hasOwn(saferAdvice, path) ? saferAdvice[path] : undefined;
  if (!fixes) return atoms;
  const fix = (body: RichText) => (body as Block[]).map((b) => fixBlock(b, fixes)) as RichText;
  return atoms.map((a) => {
    if (a._type === "rt") return { ...a, body: fix(a.body) };
    if (a._type === "faq") return { ...a, items: a.items.map((it) => ({ ...it, answer: fix(it.answer) })) };
    return a;
  });
}
