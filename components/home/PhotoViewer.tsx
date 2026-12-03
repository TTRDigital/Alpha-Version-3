"use client";

import { useEffect, useRef, useState } from "react";
import type { Img as ImgT } from "@/lib/types";
import { Img } from "@/components/ui/Img";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Project photos in a viewer: one large photo that fades to the next, a counter and arrows by
 * the title, and a row of numbered thumbnails below. Moves on by itself while on screen (paused
 * on hover and for visitors who prefer reduced motion).
 */
export function PhotoViewer({ images, head }: { images: ImgT[]; head: React.ReactNode }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const n = images.length;
  const go = (k: number) => setI(((k % n) + n) % n);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!seen || paused || n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setI((k) => (k + 1) % n), 4500);
    return () => clearTimeout(t);
  }, [i, seen, paused, n]);
  useEffect(() => {
    const t = strip.current?.children[i] as HTMLElement | undefined;
    const s = strip.current;
    if (t && s) s.scrollTo({ left: t.offsetLeft - s.clientWidth / 2 + t.clientWidth / 2, behavior: "smooth" });
  }, [i]);

  const arrow = "flex h-12 w-12 items-center justify-center rounded-full text-ink ring-1 ring-ink/20 transition-colors hover:bg-ink hover:text-paper";
  return (
    <div className="container-x" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} role="region" aria-roledescription="carousel" aria-label="Project photos">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-3xl">{head}</div>
        <div className="flex items-center gap-5">
          <p className="font-display text-[clamp(1.6rem,1.2rem+1vw,2.3rem)] font-semibold leading-none tracking-[-0.03em] text-ink" aria-live="polite">
            {pad(i + 1)}<span className="text-[0.55em] text-subtle"> / {pad(n)}</span>
          </p>
          <div className="flex gap-2">
            <button type="button" className={arrow} onClick={() => go(i - 1)} aria-label="Previous photo"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg></button>
            <button type="button" className={arrow} onClick={() => go(i + 1)} aria-label="Next photo"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></button>
          </div>
        </div>
      </div>
      <div ref={box} className="relative mt-10 aspect-[4/3] overflow-hidden rounded-[28px] bg-mist shadow-[0_40px_80px_-50px_rgb(20_24_28/0.6)] sm:aspect-[16/9]">
        {images.map((im, k) => (
          <div key={`${im.src}-${k}`} className={`absolute inset-0 transition-[opacity,transform] duration-[1100ms] ease-[cubic-bezier(.2,.7,.2,1)] ${k === i ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"}`} aria-hidden={k !== i}>
            <Img image={im} fill loading="lazy" sizes="(min-width: 1280px) 1200px, 100vw" className="object-cover" />
          </div>
        ))}
        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/25"><div key={`${i}-${paused}-${seen}`} className={`h-full bg-lime ${seen && !paused ? "animate-[grow_4.5s_linear_both]" : "w-0"}`} /></div>
      </div>
      <ul ref={strip} className="no-scrollbar mt-4 flex gap-3 overflow-x-auto pb-1">
        {images.map((im, k) => (
          <li key={`${im.src}-t${k}`} className="shrink-0">
            <button type="button" onClick={() => go(k)} aria-label={`${pad(k + 1)} Show photo ${k + 1}`} aria-current={k === i} className="group block w-[112px] text-left sm:w-[150px]">
              <span className={`relative block aspect-[4/3] overflow-hidden rounded-[12px] ring-2 transition ${k === i ? "ring-lime" : "opacity-55 ring-transparent group-hover:opacity-100"}`}>
                <Img image={{ ...im, alt: "" }} fill loading="lazy" sizes="150px" className="object-cover" />
              </span>
              <span className={`mt-2 block font-display text-[12px] font-semibold tracking-[0.04em] ${k === i ? "text-ink" : "text-subtle"}`}>{pad(k + 1)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
