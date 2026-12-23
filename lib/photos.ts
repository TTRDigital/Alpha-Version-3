import library from "@/content/legacy/photo-library.json";
import checked from "@/content/legacy/photo-tags.json";
import overrides from "@/content/legacy/v2-photo-overrides.json";
import origins from "@/content/legacy/sanity-photo-origins.json";
import type { Img } from "@/lib/types";

/**
 * Pairs a real job photo with a heading only when the heading names what the photo shows
 * ("Pools" -> a pool, "Retaining Walls" -> a retaining wall). Labels were checked by eye, one
 * photo at a time (content/legacy/photo-tags.json). Headings about anything else (consultation,
 * planning, insurance, craftsmanship, repairs, seasonal work...) get no photo: the design shows
 * the words on their own instead of a photo that does not match. Never repeats a photo on a page.
 */
type LibPhoto = Img & { tags: string[] };
const TAGS = (checked as { photos: Record<string, string[]> }).photos;
const LIB: LibPhoto[] = (library as Img[]).filter((p) => TAGS[p.src]).map((p) => ({ ...p, tags: TAGS[p.src] }));

/** Heading words -> the photo label they ask for. The first match wins, most specific first. */
const RULES: [RegExp, string][] = [
  [/\bchimneys?\b/i, "chimney"],
  [/\bpools?\b|\bspas?\b|coping/i, "pool"],
  [/fire ?pits?|fireplaces?|fire features?/i, "fire"],
  [/outdoor kitchens?/i, "kitchen"],
  [/thin ?stone|veneer/i, "veneer"],
  [/\bsteps?\b|stairs?|staircases?|stoops?|entryways?/i, "steps"],
  [/retaining|\bwalls?\b|wall block|\bblocks?\b|blockwork/i, "wall"],
  [/\bfences?\b|fencing/i, "fence"],
  [/driveways?/i, "driveway"],
  [/walkways?|\bpaths?\b|sidewalks?/i, "walkway"],
  [/patios?|\bpavers?\b|hardscap/i, "patio"],
  [/stamped|concrete/i, "concrete"],
  [/\bbricks?\b|brickwork/i, "brick"],
  [/natural stone|flagstone|bluestone|stone masonry|\bstone\b|\bmasonry\b/i, "stone"],
  [/landscap|planting|plants?\b|gardens?|flower|shrubs?|lawns?/i, "planting"],
  [/lighting/i, "lighting"],
];
/** Headings that are about a service or quality, not a thing you can photograph. */
const ABSTRACT = /repair|maintenance|restor|clean ?-?up|snow|leaf|consult|planning|proposal|approval|walk-?through|follow|insur|licens|warrant|financ|estimate|quote|why|choose|trust|reputation|satisf|communicat|team|experience|craftsman|local|value|invest|efficien|durab|versatil|reliab|timely|process|how we|faq|question|contact|offer|off\b|discount/i;

/** Headings about a quality or a step, not a service or a thing ("Driven by Trust", "Insured"). */
export const isAbstract = (heading: string) => ABSTRACT.test((heading || "").replace(/alpha\s+hardscapes/gi, " ")) || /pride|passion|quality|care|commit/i.test(heading || "");

export const photoTagFor = (raw: string): string | null => {
  // The company name is not a topic ("Get in Touch with Alpha Hardscapes" is about contact, not hardscapes)
  const heading = (raw || "").replace(/alpha\s+hardscapes/gi, " ");
  if (!heading.trim() || ABSTRACT.test(heading)) return null;
  return RULES.find(([re]) => re.test(heading))?.[1] ?? null;
};

/** Every subject a photo can be labelled with. */
export const ALL_LABELS = [...new Set(RULES.map(([, t]) => t))];

/** Whether some text mentions the thing a photo label stands for (e.g. "stone steps" for "steps"). */
export const textMentions = (text: string, label: string): boolean => {
  const t = (text || "").replace(/alpha\s+hardscapes/gi, " ");
  return RULES.some(([re, tag]) => tag === label && re.test(t));
};

/*
 * A built-in photo moved into Sanity is shown from Sanity's CDN (so the client's edit link can find and swap it), but keeps the
 * address it had here for every lookup by address: its labels, the photos chosen by eye, and never repeating a photo on a page.
 * Sanity names an image by the SHA-1 of its file; content/legacy/sanity-photo-origins.json (scripts/photo-origins.mjs) maps it back.
 * A photo uploaded later in Sanity is not in the map and keeps its own address.
 */
const ORIGINS = origins as Record<string, string>;
const SANITY_IMAGE = /^https:\/\/cdn\.sanity\.io\/images\/[a-z0-9]+\/[a-z0-9_-]+\/([0-9a-f]{40})-\d+x\d+\.[a-z]+/;
export const photoKey = (src: string, alt?: string): string => {
  const m = SANITY_IMAGE.exec(src || "");
  if (!m) return src;
  // The same photo under two names (two gallery tabs) is one Sanity image: its alt text says which name it was
  return (alt && ORIGINS[`${m[1]}|${alt}`]) || ORIGINS[m[1]] || src;
};

/** What a photo was checked to show (empty when it is not one of the labelled job photos). */
export const labelsOf = (src: string): string[] => TAGS[photoKey(src)] || [];

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const ALL = library as Img[];
const OV = overrides as { byHeading: Record<string, string>; heroByPath: Record<string, string | null>; projectsFirst: Record<string, string[]>; cropped: Record<string, { src: string; width: number; height: number }> };
const bySrc = (src?: string): Img | null => (src ? ALL.find((p) => p.src === src) || null : null);
const norm = (h: string) => (h || "").replace(/\s+/g, " ").replace(/:$/, "").trim();
/** A photo chosen by eye for this heading (Second Version), if there is one. */
export const overridePhoto = (heading: string): Img | null => bySrc(OV.byHeading[norm(heading)]);
/**
 * A page's top photo chosen by eye (when the live page's own photo does not show its subject).
 * Returns undefined when the page has no entry (use the page's own photo) and null when the entry
 * says the page should open without a photo (nothing in the library shows its subject, e.g. snow).
 */
export const heroOverride = (path: string): Img | null | undefined => {
  if (!(path in OV.heroByPath)) return undefined;
  const src = OV.heroByPath[path];
  return src === null ? null : bySrc(src);
};
/** The photo a page or post opens with: the one chosen by eye, else the page's own. */
export const heroFor = (path: string, own: Img | null | undefined): Img | null => {
  const o = heroOverride(path);
  return o === undefined ? own || null : o;
};
/** Photos chosen by eye to open a page's project strip, before the ones matched by label. */
export const projectsFirst = (path: string): Img[] => (OV.projectsFirst[path] || []).flatMap((src) => bySrc(src) || []);
/** Photos with black bars baked in are served as a trimmed copy of the same photo. */
export const cropped = (src: string) => OV.cropped[src] || null;

/** Returns a matching job photo for a heading, or null when none truly matches. */
export type Picker = (heading: string) => Img | null;

export function createPicker(used: Iterable<string>): Picker {
  const taken = new Set([...used].map((s) => photoKey(s)));
  return (heading: string) => {
    const chosen = overridePhoto(heading);
    if (chosen && !taken.has(chosen.src)) { taken.add(chosen.src); return chosen; }
    const tag = photoTagFor(heading);
    if (!tag) return null;
    const pool = LIB.filter((p) => !taken.has(p.src) && p.tags.includes(tag));
    if (!pool.length) return null;
    const wide = pool.filter((p) => (p.width || 1) >= (p.height || 1));
    const from = wide.length ? wide : pool;
    const choice = from[hash(heading) % from.length];
    taken.add(choice.src);
    const { tags: _tags, ...img } = choice;
    void _tags;
    return img;
  };
}

/**
 * A service page's own project strip: up to `max` job photos that show what the heading names
 * ("Pools" -> pool photos), none from `exclude` (the page's other photos), and none of the
 * originals that have a trimmed copy. Wide photos first.
 */
export function projectPhotosFor(heading: string, exclude: Iterable<string>, max = 8): Img[] {
  const tag = photoTagFor(heading);
  if (!tag) return [];
  const skip = new Set([...exclude].map((s) => photoKey(s)));
  const pool = LIB.filter((p) => !skip.has(p.src) && p.tags.includes(tag) && !(p.src in OV.cropped) && !p.src.includes("/ba/"));
  const wide = pool.filter((p) => (p.width || 1) >= (p.height || 1));
  const tall = pool.filter((p) => !wide.includes(p));
  return [...wide, ...tall].slice(0, max).map(({ tags: _tags, ...img }) => { void _tags; return img; });
}
