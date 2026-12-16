/**
 * The gallery page's filter tabs (same names as the live site), and how a photo is sorted into one.
 * Shared by the gallery (components/ui/GalleryFilter.tsx) and the Studio's "Gallery filter" field.
 *
 * A photo's tab is the one chosen in the Studio, if any. Otherwise it is read from the photo's
 * file name: the built-in photos have names like "paver-patio-cheshire.jpg". Sanity serves images
 * under a hashed address, so the original file name (asset->originalFilename) is checked too.
 */
export const GALLERY_TABS: [string, RegExp][] = [
  ["Patios", /patio/i],
  ["Retaining Walls", /retaining-wall|wall-block|stone-wall/i],
  ["Paths", /walkway|path/i],
  ["Stairs", /stairs|steps/i],
  ["Pools", /pool/i],
  ["Beds", /-bed-|planting/i],
  ["Fire Pits", /fire-pit|fireplace/i],
  ["Fences", /fence/i],
];

export const GALLERY_TAB_NAMES = GALLERY_TABS.map(([t]) => t);

export function galleryTabOf(im: { src: string; name?: string | null; filter?: string | null }): string | undefined {
  if (im.filter && GALLERY_TAB_NAMES.includes(im.filter)) return im.filter;
  const text = `${im.name || ""} ${im.src}`;
  return GALLERY_TABS.find(([, re]) => re.test(text))?.[0];
}
