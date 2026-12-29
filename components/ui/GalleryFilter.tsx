"use client";

import { useState } from "react";
import type { Img as ImgT } from "@/lib/types";
import { PhotoButton } from "./PhotoGrid";
import { useLightbox } from "./Lightbox";

/** The gallery's filter tabs, sorted by what each photo shows. The names are Sebastian's (Dec 29; TTR-6141): Walls, Steps, Landscaping and Fire
 *  Features; only the words on the buttons changed, each tab still picks the same photos. */
const TABS: [string, RegExp][] = [
  ["Patios", /patio/i],
  ["Walls", /retaining-wall|wall-block|stone-wall/i],
  ["Paths", /walkway|path/i],
  ["Steps", /stairs|steps/i],
  ["Pools", /pool/i],
  ["Landscaping", /-bed-|planting/i],
  ["Fire Features", /fire-pit|fireplace/i],
  ["Fences", /fence/i],
];
const tabFor = (address: string) => TABS.find(([, re]) => re.test(address))?.[0];

/**
 * `keys`: the address each photo is sorted by, in the same order as `images`. A built-in photo moved into Sanity keeps its old
 * file name there (lib/photos.ts photoKey, worked out on the server), so it stays under the same tab.
 */
export function GalleryFilter({ images, keys }: { images: ImgT[]; keys?: string[] }) {
  const byImage = new Map(images.map((im, i) => [im, tabFor(keys?.[i] ?? im.src)]));
  const tabOf = (im: ImgT) => byImage.get(im);
  const [tab, setTab] = useState("All");
  const tabs = ["All", ...TABS.map(([t]) => t).filter((t) => images.some((im) => tabOf(im) === t))];
  // The viewer steps through the photos of the chosen tab only
  const shown = images.filter((im) => tab === "All" || tabOf(im) === tab);
  const { open, box } = useLightbox(shown);
  return (
    <div>
      {box}
      <div className="no-scrollbar -mx-5 mb-8 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0" role="tablist" aria-label="Filter the gallery">
        {tabs.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`shrink-0 rounded-full px-5 py-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors ${tab === t ? "bg-ink text-paper" : "text-ink ring-1 ring-ink/15 hover:ring-ink"}`}>
            {t}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
        {images.map((im, i) => (
          <figure key={`${im.src}-${i}`} className={`media relative aspect-[4/3] ${tab === "All" || tabOf(im) === tab ? "" : "hidden"}`}>
            {/* The top row is the first thing in view: those photos load first, not lazily */}
            <PhotoButton image={im} index={shown.indexOf(im)} open={open} high={i < 2} eager={i < 4} sizes="(min-width: 1280px) 400px, (min-width: 768px) 33vw, 50vw" />
          </figure>
        ))}
      </div>
    </div>
  );
}
