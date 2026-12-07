"use client";

import { Children, useCallback, useEffect, useRef, useState } from "react";

/**
 * Horizontal carousel: a swipeable track of slides with previous / next buttons and a
 * "01 / 08" counter. Every slide is in the page's HTML (search engines and screen readers
 * see all of them); the buttons only scroll the track.
 */
export function Carousel({ children, label, slideClass = "w-[82%] sm:w-[58%] lg:w-[44%]", dark = false, controlsClass = "justify-end", controlsAbove = true }: { children: React.ReactNode; label: string; slideClass?: string; dark?: boolean; controlsClass?: string; controlsAbove?: boolean }) {
  const track = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);
  const [atEnd, setAtEnd] = useState(false);
  const slides = Children.toArray(children);
  const count = slides.length;

  const update = useCallback(() => {
    const t = track.current;
    if (!t) return;
    const items = [...t.children] as HTMLElement[];
    const left = t.scrollLeft + 1;
    let i = 0;
    items.forEach((el, k) => { if (el.offsetLeft - items[0].offsetLeft <= left) i = k; });
    setIndex(i);
    setAtEnd(t.scrollLeft + t.clientWidth >= t.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const t = track.current;
    if (!t) return;
    update();
    t.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { t.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [update]);

  const go = (dir: 1 | -1) => {
    const t = track.current;
    if (!t) return;
    const items = [...t.children] as HTMLElement[];
    const next = Math.max(0, Math.min(count - 1, index + dir));
    t.scrollTo({ left: items[next].offsetLeft - items[0].offsetLeft, behavior: "smooth" });
  };

  // Solid lime buttons so the arrows read at a glance; the one you cannot press goes quiet but stays visible
  const btn = `flex h-12 w-12 items-center justify-center rounded-full bg-lime text-coal shadow-[0_10px_24px_-10px_rgb(50_205_50/0.7)] transition-[background-color,transform] hover:bg-lime-hover active:scale-95 disabled:shadow-none sm:h-14 sm:w-14 ${dark ? "disabled:bg-white/10 disabled:text-white/40 disabled:ring-1 disabled:ring-white/20" : "disabled:bg-ink/5 disabled:text-ink/30 disabled:ring-1 disabled:ring-ink/10"}`;
  const controls = count > 1 && (
    <div className={`flex items-center gap-4 ${controlsAbove ? "mb-8" : "mt-2"} ${controlsClass}`}>
      <button type="button" className={btn} onClick={() => go(-1)} disabled={index === 0} aria-label="Previous">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
      </button>
      <span className={`min-w-[4.5rem] text-center font-sans text-[12px] font-semibold tracking-[0.2em] ${dark ? "text-white/80" : "text-muted"}`} aria-live="polite">
        {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
      </span>
      <button type="button" className={btn} onClick={() => go(1)} disabled={atEnd} aria-label="Next">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </button>
    </div>
  );
  return (
    <div role="region" aria-roledescription="carousel" aria-label={label}>
      {controlsAbove && controls}
      <ul ref={track} className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-6 md:-mx-10 md:scroll-px-10 md:px-10 lg:gap-6" tabIndex={0}>
        {slides.map((s, i) => (
          <li key={i} className={`relative shrink-0 snap-start ${slideClass}`} aria-label={`${i + 1} of ${count}`}>{s}</li>
        ))}
      </ul>
      {!controlsAbove && controls}
    </div>
  );
}
