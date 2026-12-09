"use client";

import { useState } from "react";
import type { Img as ImgT } from "@/lib/types";
import { PhotoButton } from "./PhotoGrid";
import { useLightbox } from "./Lightbox";

/** The live gallery's filter tabs (same names), sorted by what each photo shows. */
const TABS: [string, RegExp][] = [
  ["Patios", /patio/i],
  ["Retaining Walls", /retaining-wall|wall-block|stone-wall/i],
  ["Paths", /walkway|path/i],
  ["Stairs", /stairs|steps/i],
  ["Pools", /pool/i],
  ["Beds", /-bed-|planting/i],
  ["Fire Pits", /fire-pit|fireplace/i],
  ["Fences", /fence/i],
];
const tabOf = (im: ImgT) => TABS.find(([, re]) => re.test(im.src))?.[0];

export function GalleryFilter({ images }: { images: ImgT[] }) {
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
            <PhotoButton image={im} index={shown.indexOf(im)} open={open} high={i < 2} eager={i < 6} sizes="(min-width: 1280px) 400px, (min-width: 768px) 33vw, 50vw" />
          </figure>
        ))}
      </div>
    </div>
  );
}
