"use client";

import { useEffect, useRef, useState } from "react";
import type { Img as ImgT } from "@/lib/types";
import { useSwap } from "@/components/ui/PhotoSwaps";

/**
 * Full-screen photo viewer: a tap on a gallery photo opens it over the page, as large as the
 * screen allows. Arrows, a swipe or the keyboard move between photos; the X, the Escape key or a
 * tap outside the photo closes it. The page behind does not scroll while it is open.
 */
export function Lightbox({ images, index, onClose, onIndex }: { images: ImgT[]; index: number; onClose: () => void; onIndex: (i: number) => void }) {
  const closeBtn = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);
  const n = images.length;
  const im = images[index];
  const sw = useSwap(im?.src);
  const step = (d: number) => onIndex((index + d + n) % n);

  useEffect(() => {
    closeBtn.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", key);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", key); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, n]);

  // a photo the client swapped on this page (TTR-6111) shows full size as the new photo too (the hook runs before the early return below)
  const full = sw ? sw.image.src : im?.src;
  if (!im) return null;
  const btn = "flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime";
  return (
    <div role="dialog" aria-modal="true" aria-label={`Photo ${index + 1} of ${n}`} className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0b0e0c]/95 p-3 sm:p-8" onClick={onClose}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { const x0 = touchX.current; touchX.current = null; if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 48) step(dx < 0 ? 1 : -1); }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the full photo, shown as is */}
      <img key={full} src={full} alt={im.alt || ""} className="max-h-[calc(100svh-5.5rem)] max-w-full select-none rounded-lg object-contain shadow-[0_30px_80px_-20px_rgb(0_0_0/0.8)] sm:max-h-[calc(100svh-4rem)]" onClick={(e) => e.stopPropagation()} draggable={false} />
      <button ref={closeBtn} type="button" className={`${btn} absolute right-3 top-3 sm:right-5 sm:top-5`} onClick={(e) => { e.stopPropagation(); onClose(); }} aria-label="Close">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      {n > 1 && (
        <>
          <button type="button" className={`${btn} absolute left-3 top-1/2 -translate-y-1/2 sm:left-5`} onClick={(e) => { e.stopPropagation(); step(-1); }} aria-label="Previous photo">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          </button>
          <button type="button" className={`${btn} absolute right-3 top-1/2 -translate-y-1/2 sm:right-5`} onClick={(e) => { e.stopPropagation(); step(1); }} aria-label="Next photo">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </button>
          <p className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-4 py-1.5 font-sans text-[12px] font-semibold tracking-[0.12em] text-white backdrop-blur">{index + 1} / {n}</p>
        </>
      )}
    </div>
  );
}

/** Wraps a set of photos: `open(i)` shows photo i in the viewer. */
export function useLightbox(images: ImgT[]) {
  const [index, setIndex] = useState<number | null>(null);
  const box = index !== null ? <Lightbox images={images} index={index} onClose={() => setIndex(null)} onIndex={setIndex} /> : null;
  return { open: setIndex, box };
}
