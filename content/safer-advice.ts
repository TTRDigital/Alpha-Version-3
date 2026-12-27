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
 * - Grills: https://www.cpsc.gov/s3fs-public/GasGrill_factsheet_2013.pdf (10 ft, gas), https://www.usfa.fema.gov/prevention/outdoor-fires/, and the makers' manuals
 * - Digging: https://portal.ct.gov/PURA/Gas-Pipeline-Safety/Call-Before-You-Dig/CBYD-Clearinghouse-and-Homeowners, https://cbyd.com/homeowner/faq
 * - Wall permits: 2022 Connecticut State Building Code, 105.2 item 4 (no permit up to 3 ft, unless the wall holds a surcharge). A new edition is due: check it then.
 * - Pools: 2020 National Electrical Code, 680.26(B)(2)
 * - Carbon monoxide: https://www.epa.gov/burnwise/burn-wise-installation-and-maintenance, https://www.cpsc.gov/s3fs-public/464-Invisible_Killer_082022_0.pdf
 * - Pressure washers: https://www.cdc.gov/natural-disasters/safety/pressure-washer-safety.html. Stone dust: https://www.osha.gov/sites/default/files/publications/OSHA_FS-3631.pdf
 * - Ash: https://portal.ct.gov/das/press-room/press-releases/2025/fire-safe-ct-ash-disposal
 * - Wood fires: https://www.southingtonct.gov/departments/fire_department/outdoor_burning_information.php, https://ecode360.com/8892049 (Branford),
 *   https://www.madisonct.org/1536/Open-Burning-and-Outdoor-Recreational-Fi
 */
type Fix = readonly [was: string, now: string];
/** The old words stay, and these follow them. */
const add = (was: string, more: string): Fix => [was, `${was} ${more}`];

const CALL_811 = "Call 811 at least two full working days before you dig, and wait for the marks. It’s free, but lines you own yourself, such as one to a pool or shed, may not get marked.";

export const saferAdvice: Readonly<Record<string, readonly Fix[]>> = {
  "/uncategorized/patio-around-outdoor-kitchen-ct/": [
    ["Use pergolas, roofs, or strategically placed plantings to reduce sun and wind on cooking surfaces.",
      "Use a pergola, roof or plantings to shelter the seating, not the grill. Never put a grill or oven under a wood pergola, eaves, branches or anything else that can burn. Use a roof that can’t burn only if the appliance’s manual and your town’s building department both allow it, with any hood the manual calls for."],
    ["A single cooking wall parallel to the house. Best where tight footprints or utility access along the house simplify gas and electric runs.",
      "A single cooking wall, set well away from the house. The U.S. Consumer Product Safety Commission says to use a gas grill at least 10 feet from your house or any building. Go closer only if the grill’s manual and your town’s building department both allow it."],
    ["Finally, a modest roof or pergola increases season length", "Finally, a modest roof or pergola over the seating, not the grill, increases season length"],
    ["Locate the oven where smoke does not blow toward living spaces and confirm roof and pergola clearances if you site the oven near overhead structures.",
      "Locate the oven where smoke does not blow toward living spaces, and never under a wood pergola, eaves or branches. Use a roof that can’t burn only if the oven’s manual and your town’s building department both allow it."],
  ],

  "/blog/backyard-remodel-ideas-connecticut/": [
    ["Put the cooking wall on the sheltered side of the home, extend", "Put the cooking wall out of the wind but well away from the house, eaves and branches, extend"],
    // The towns' rules in the words of the fire pit articles
    ["Combine a gas or wood-burning fire pit with a built-in bench set into a small retaining wall for wind protection and acoustic buffering.",
      "Combine a gas or wood-burning fire pit with a built-in masonry bench set into a small retaining wall for wind protection and acoustic buffering. Ask your town’s fire marshal first, because the distance for a wood fire differs from town to town. Southington asks for at least 15 feet from any building, tree, fence or anything else that can burn, and no fire at all within 100 feet of woods or grassland. Branford requires 20 feet, including from the property line and from vehicles. Madison requires 25 feet. While you plan, leave at least 25 feet between a wood fire and your house, trees, fences, property line and anything else that can burn. Your town may want more, and near woods or grassland 25 feet can be far too close, so don’t build a wood-burning pit or light a fire until you have your own town’s answer. Never put any fire pit, wood or gas, under a roof, pergola or branches. A gas fire pit also needs at least the side and overhead clearances in its manual."],
    add("step down to a masonry patio that holds the grill, bar, and a conversation area.", "Keep the grill at least 10 feet from the house and well clear of the deck and its railings."),
    ["Mark utilities before digging.", "Call 811 at least two full working days before anyone digs, and wait for the marks."],
    add("Yes, if the site is flat and the scope is small.", CALL_811),
  ],

  "/blog/outdoor-kitchen-cost-connecticut/": [
    add("A pergola or covered roof will add structural footings, framing and potentially roofing tie‑in work.",
      "Never put a grill or pizza oven under a wood pergola. Use a roof that can’t burn only if the appliance’s manual and your town’s building department both allow it."),
  ],

  "/blog/patio-installation-cost-connecticut-cost-guide/": [
    ["If you DIY, account for:",
      "If you DIY, contact Call Before You Dig first, at 811 or cbyd.com, at least two full working days before you dig and no more than 30 days ahead. It’s free. Connecticut requires it before digging with power equipment, and you should do it before hand digging too. Wait for the marks. Lines you own yourself, such as one to a pool or shed, may not get marked, so have a private locator find those. Then account for:"],
    add("Cutting tools and a masonry blade for irregular edges.",
      "Rent a saw made for wet cutting and use it outdoors with the water running, because dry cutting throws silica dust that can permanently damage your lungs. Plug an electric one into a GFCI outlet, and never run water on a saw that isn’t built for it. Wear eye and hearing protection and an N95 or better mask, and keep others away."),
    add("Yes, if you have time and comfort with grading, compaction and cutting pavers.", CALL_811),
  ],
  "/uncategorized/paver-patio-vs-natural-stone-patio-connecticut/": [add("DIY is feasible for small, level projects if you have excavation, compaction, and stone-setting experience.", CALL_811)],
  "/blog/hardscaping-pavers-contractor-complete-guide-to-planning-installation-and-maintenance/": [add("DIY works for small, level projects if you have experience in grading and compaction.", CALL_811)],
  "/blog/hardscaping-pavers-planning-your-outdoor-space/": [add("This can save money but requires careful planning and execution.", CALL_811)],

  "/blog/leaning-retaining-wall-repair-or-rebuild-connecticut/": [
    ["A quick test: stand at one end and sight down the face.", "A quick test, only if the wall isn’t bulging, shedding blocks or visibly moving: stand at one end and sight down the face."],
    ["Under the building code Connecticut follows, a retaining wall generally needs a building permit once it is over 4 feet tall, measured from the bottom of the footing to the top of the wall, and a wall of any height needs one if it holds up extra load, called a surcharge, such as a driveway, a building or a slope rising behind it.",
      "Under Connecticut’s building code, a retaining wall needs a building permit once it is over 3 feet tall, measured from the finished ground at the bottom of the wall to the finished ground at the top. A wall of any height needs one if it holds up extra load, called a surcharge, such as a driveway or a building. A slope rising behind the wall can count too, so ask."],
    ["Keep people and cars off the low side until someone has looked at it.",
      "Keep people and cars away from the wall, both on the ground above it and on the low side, until an engineer or an experienced contractor has looked at it. If you can see it move, or blocks or soil are falling, stay clear and call 911. If it holds up a building or a road, call your town’s building department right away."],
    ["send us a few photos or ask for a visit.", "send us a few photos taken from well back, or ask for a visit."],
  ],

  "/chimney-installation-and-repair-connecticut/": [
    ["Signs include cracked bricks, loose mortar, water leaks, or smoke drafting issues.",
      "Signs include cracked bricks, loose mortar, water leaks, or smoke coming back into the room. If smoke comes back or the flue is cracked, stop using the fireplace and anything else that vents through that chimney, such as a furnace or water heater, until it has been inspected, because carbon monoxide can get into the house. Have working carbon monoxide alarms on every level and outside bedrooms. If one sounds, get everyone outside, call 911 from there and stay out until the fire department says it’s safe."],
  ],

  "/blog/prepare-patio-for-winter-connecticut/": [
    add("Power-wash the surface to remove dirt, organic growth, and old sand.",
      "Never point the spray at yourself or anyone else, and keep children away. Get medical care right away for any spray wound, even a small one. Use a gas-powered washer only outdoors, at least 20 feet from windows, doors and vents, and plug an electric one into a GFCI outlet."),
    add("A solvent-based or blended sealer stabilizes joint sand, reduces water penetration, and makes it easier to clear snow without lifting grains.",
      "Solvent-based sealer and its vapor catch fire easily. Before you open it, put out every fire, grill, heater and pilot light nearby and shut the windows and doors, and don’t smoke or light anything until it is dry. Don’t breathe the vapor, and follow the label."),
  ],

  "/blog/pool-patio-materials-connecticut/": [
    ["Confirm local setbacks and whether any pool-related site work requires a permit.",
      "Ask your town’s building department about setbacks, permits, the safety barrier and electrical bonding before any work around a pool, even if you’re only replacing the patio. Bonding protects swimmers from electric shock. For a permanent pool, the electrical code calls for it in the ground or paving out to 3 feet from the pool’s inside walls. Have a licensed electrician check or install it before any pavers, stone or concrete go down, and ask the town when it has to be inspected."],
  ],

  "/blog/fire-pit-on-paver-patio-connecticut/": [
    ["Move it now and then so one spot does not take all the heat, and sweep up ash before rain turns it into a stain.",
      "Put the fire all the way out before you leave it. Let the bowl cool completely, then move it now and then so one spot does not take all the heat. Clear the ash before rain turns it into a stain, but treat it as hot even days later: put it in a metal can, soak it with water there, close the lid tightly and keep the can outdoors, at least 10 feet from any building. Never put it straight in the trash."],
  ],

  "/uncategorized/hardscape-upgrades-before-fall/": [
    ["Run conduit now for future lighting or outdoor kitchen power to avoid disrupting finished surfaces later.",
      "Have a licensed electrician run conduit now for future lighting or outdoor kitchen power, with your town’s permit and inspection, to avoid disrupting finished surfaces later. Call 811 at least two full working days before anyone digs, and wait for the marks."],
    ["Gas hookups and masonry finishes benefit from licensed trades",
      "Leave gas hookups to a licensed contractor, with your town’s permit and inspection. For a wood pit, ask your town’s fire marshal first where it may go. Masonry finishes also benefit from a pro."],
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
