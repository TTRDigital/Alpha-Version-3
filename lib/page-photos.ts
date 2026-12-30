/**
 * Photos replaced on ONE page only, in code (Sebastian's picks, approved by Kia, Dec 29; TTR-6114, TTR-6131). Keyed by the page's address and the
 * built-in photo it replaces, so a photo shown on several pages (2025-05-grid-image-3.webp) changes only on the page listed here. The shared file is
 * never overwritten. The photo's alt text stays the built-in one. A client's own photo swap in Sanity (photoSwaps) for the same place still wins.
 * To undo or move one, change its one line.
 * Pure (no imports at run time) so the seed and the tests can load it.
 */
export type PagePhoto = { src: string; width: number; height: number };

export const PAGE_PHOTOS: Record<string, Record<string, PagePhoto>> = {
  // TTR-6114
  "/retaining-walls-connecticut/": {
    "/images/site/2025-05-grid-image-3.webp": { src: "/images/site/2026-12-retaining-walls-img-5476.webp", width: 1299, height: 787 },   // IMG_5476.JPG
    "/images/site/2025-09-mop5jawq-comp.webp": { src: "/images/site/2026-12-retaining-walls-img-5477.webp", width: 1242, height: 1242 },  // IMG_5477.JPG
    "/images/site/2026-07-retaining-wall-stoneyard-stone-veneer-b.webp": { src: "/images/site/2026-12-retaining-walls-img-5475.webp", width: 1000, height: 750 },   // IMG_5475.WEBP
    "/images/site/2025-09-img-6896-comp.webp": { src: "/images/site/2026-12-retaining-walls-img-5478.webp", width: 1200, height: 675 },   // IMG_5478.JPG
  },
  // TTR-6131
  "/deck-builders-connecticut/": {
    "/images/site/2025-05-grid-image-3.webp": { src: "/images/site/2026-12-deck-cb98f85c.webp", width: 1600, height: 739 },
  },
};

/** The page's own replaced photos, as photo swaps without a Sanity key (the editing bar treats them like built-in photos). */
export function pagePhotoSwaps(path: string): Record<string, { key: string; image: { src: string; alt: string; width: number; height: number } }> {
  const list = PAGE_PHOTOS[path] || {};
  return Object.fromEntries(Object.entries(list).map(([from, p]) => [from, { key: "", image: { src: p.src, alt: "", width: p.width, height: p.height } }]));
}

/** Menu tile photos replaced on every page (Sebastian's pick, approved by Kia and Ben, Dec 29; TTR-6131): keyed by the menu item's link. The tile's
 *  alt text stays the one it had. */
export const NAV_PHOTOS: Record<string, PagePhoto> = {
  "/outdoor-kitchens-connecticut/": { src: "/images/site/2026-12-deck-img-5479.webp", width: 1600, height: 1067 },   // IMG_5479.JPG
};
