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
  // TTR-6190 (Sebastian's picks, Dec 30; Kia: push them live)
  "/": {
    "/images/site/2025-05-landscaping-image-1.webp": { src: "/images/site/2026-12-home-b09b3769.webp", width: 1200, height: 1600 },   // Paver-patio-with-granite-edge.jpeg
    "/images/site/2025-09-img-0195-comp.webp": { src: "/images/site/2026-12-home-eeab7259.webp", width: 1200, height: 1600 },   // Flagstone-patio-by-house.jpeg
    "/images/site/2025-09-img-4607-comp.webp": { src: "/images/site/2026-12-home-a7804168.webp", width: 1200, height: 1600 },   // IMG_2175.jpg
  },
  // TTR-6193 (Sebastian's picks, Dec 30; Kia: push them live)
  "/fire-features-connecticut/": {
    "/images/site/2026-07-patio-1804.webp": { src: "/images/site/2026-12-fire-features-68ef2297.webp", width: 1145, height: 1600 },   // IMG_5500.jpeg
    "/images/site/2025-06-img-9322.webp": { src: "/images/site/2026-12-fire-features-4a394433.webp", width: 1280, height: 896 },   // unnamed-2-.jpg
    "/images/site/2024-11-alphahardscapes-image-5.webp": { src: "/images/site/2026-12-fire-features-2e7efab3.webp", width: 452, height: 678 },   // Outdoor-stone-fireplace.jpeg
  },
  // TTR-6201 (Sebastian's picks, Dec 30; Kia: push them live)
  "/outdoor-kitchens-connecticut/": {
    "/images/site/2025-06-img-9324-1.webp": { src: "/images/site/2026-12-outdoor-kitchens-cc0ad17e.webp", width: 848, height: 488 },   // Outdoor-kitchen-stone-counter.png
  },
  // TTR-6203 (Sebastian's picks, Dec 30; Kia: push them live)
  "/landscaping/": {
    "/images/site/ba/2025-05-before-after-3-after.webp": { src: "/images/site/2026-12-landscaping-1afbb975.webp", width: 1600, height: 1600 },   // walls-steps-stone-retaining-wall-bluestone-steps-pool-terrac
  },
  // TTR-6208 (Sebastian's picks, Dec 30; Kia: push them live)
  "/pool-builders-south-connecticut/": {
    "/images/site/2025-09-1000004169-comp.webp": { src: "/images/site/2026-12-pool-builders-south-e5217cb5.webp", width: 1344, height: 756 },   // Gemini_Generated_Image_407765dd2fa8f7ef.jpeg
    "/images/site/2026-04-pool-installation.webp": { src: "/images/site/2026-12-pool-builders-south-a0bb2538.webp", width: 1368, height: 770 },   // IMG_3203.webp
  },
  // TTR-6213 (Sebastian's picks, Dec 30; Kia: push them live)
  "/outdoor-living-packages-connecticut/": {
    "/images/site/2025-06-outdoor-image.webp": { src: "/images/site/2026-12-outdoor-living-packages-6943735a.webp", width: 1200, height: 899 },
    "/images/site/2026-07-patio-1804.webp": { src: "/images/site/2026-12-outdoor-living-packages-dff55b08.webp", width: 600, height: 587 },   // Outdoor-stone-fireplace.webp: the nearest photo slot (Ben, Dec 30)   // nce-planting-bed-pool-seating-patio-porcelain-hot-tub-lighti
  },
  // TTR-6215 (Sebastian's picks, Dec 30; Kia: push them live)
  "/stone-steps-connecticut/": {
    "/images/site/2025-09-1000004169-comp.webp": { src: "/images/site/2026-12-stone-steps-83b4b147.webp", width: 1600, height: 1200 },   // Paver-front-steps-and-walkway.jpeg
    "/images/site/2024-11-alphahardscapes-image-5.webp": { src: "/images/site/2026-12-stone-steps-bc036400.webp", width: 1600, height: 1200 },   // Stone-front-steps-and-walkway.jpeg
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
