"use client";
/**
 * Photo swaps (TTR-6111): the client replaces a photo on a page whose content is built into the code (home, the service pages) from the editing bar.
 * A photoSwaps document per page (sanity/schemas/documents.ts) keeps a list: { from: the built-in photo's address, image: the photo shown instead }. Only the photo changes:
 * the words, layout and every SEO field still come from the built-in copy. Every photo on the page goes through Img, which asks here first.
 * data-ttr-field tells the editing bar exactly which swap a photo is, so a replace lands on that entry and nowhere else.
 */
import { createContext, useContext, type ReactNode } from "react";
import type { Img } from "@/lib/types";

export type PhotoSwap = { key: string; image: Img };
const Swaps = createContext<Record<string, PhotoSwap>>({});

export function PhotoSwaps({ swaps, children }: { swaps: Record<string, PhotoSwap>; children: ReactNode }) {
  return <Swaps.Provider value={swaps}>{children}</Swaps.Provider>;
}

/** The swap for a built-in photo on this page, or null. */
export function useSwap(src: string | undefined): PhotoSwap | null {
  const all = useContext(Swaps);
  return (src && all[src]) || null;
}
