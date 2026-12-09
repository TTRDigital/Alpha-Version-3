"use client";

import { createContext, useContext } from "react";
import type { Img as ImgT } from "@/lib/types";
import { Img } from "./Img";
import { useLightbox } from "./Lightbox";

const OpenCtx = createContext<((i: number) => void) | null>(null);

/**
 * Photos that open full screen when tapped: the gallery grid and the project strips use it.
 * Wrap the photos in `Openable`; each `PhotoButton` inside opens the lightbox at its index.
 */
export function Openable({ images, children }: { images: ImgT[]; children: React.ReactNode }) {
  const { open, box } = useLightbox(images);
  return <OpenCtx.Provider value={open}>{children}{box}</OpenCtx.Provider>;
}

export function PhotoButton({ image, index, open: given, sizes, className = "", eager = false, high = false }: { image: ImgT; index: number; open?: (i: number) => void; sizes: string; className?: string; eager?: boolean; /** The page's main picture (first in view): fetched first */ high?: boolean }) {
  const ctx = useContext(OpenCtx);
  const open = given ?? ctx;
  return (
    <button type="button" onClick={() => open?.(index)} className={`group block h-full w-full cursor-zoom-in text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime ${className}`} aria-label={`Open photo: ${image.alt || "project photo"}`}>
      <Img image={image} fill loading={eager || high ? "eager" : "lazy"} fetchPriority={high ? "high" : eager ? undefined : "low"} sizes={sizes} className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]" />
    </button>
  );
}
