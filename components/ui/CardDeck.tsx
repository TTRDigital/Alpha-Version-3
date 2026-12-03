"use client";

import { Children, useEffect, useRef, useState } from "react";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Flash cards as a deck you flip through with arrows: the card in front is the one you read,
 * the next two peek out beneath it. Previous / Next buttons (and a swipe on touch screens) move
 * through the deck; nothing moves with the page scroll. Every card is in the page's HTML, so
 * search engines and screen readers see all of them; the cards behind are simply inert.
 */
export function CardDeck({ children, label, start = 0, total, className = "" }: { children: React.ReactNode; label: string; start?: number; total?: number; className?: string }) {
  const cards = Children.toArray(children);
  const n = cards.length;
  const count = total ?? n;
  const [i, setI] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const live = useRef<HTMLDivElement>(null);

  const go = (dir: 1 | -1) => setI((k) => Math.max(0, Math.min(n - 1, k + dir)));

  useEffect(() => {
    const el = live.current;
    if (!el) return;
    const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight") setI((k) => Math.min(n - 1, k + 1)); else if (e.key === "ArrowLeft") setI((k) => Math.max(0, k - 1)); };
    el.addEventListener("keydown", key);
    return () => el.removeEventListener("keydown", key);
  }, [n]);

  const onDown = (e: React.PointerEvent) => { if (e.pointerType !== "mouse") touch.current = { x: e.clientX, y: e.clientY }; };
  const onUp = (e: React.PointerEvent) => {
    const t = touch.current; touch.current = null;
    if (!t) return;
    const dx = e.clientX - t.x, dy = e.clientY - t.y;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1);
  };

  const btn = "flex h-12 w-12 items-center justify-center rounded-full bg-surface text-ink ring-1 ring-line-deep transition-colors hover:bg-lime hover:text-coal hover:ring-lime disabled:pointer-events-none disabled:opacity-30";
  return (
    <div ref={live} role="region" aria-roledescription="carousel" aria-label={label} className={`deck ${className}`} tabIndex={-1}>
      <div className="deck-stage" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { touch.current = null; }}>
        {cards.map((c, k) => {
          const off = k - i;
          const pos = off < 0 ? "gone" : off === 0 ? "active" : off === 1 ? "back1" : off === 2 ? "back2" : "hidden";
          return (
            <div key={k} className="deck-item" data-pos={pos} inert={off !== 0 || undefined} aria-hidden={off !== 0 || undefined} aria-roledescription="slide" aria-label={`${k + 1} of ${n}`}>
              {c}
            </div>
          );
        })}
      </div>
      {n > 1 && (
        <div className="mt-6 flex items-center justify-between gap-4 sm:mt-8">
          <p className="font-display text-[12px] font-semibold tracking-[0.18em] text-subtle" aria-live="polite">
            {pad(start + i + 1)} / {pad(count)}
          </p>
          <div className="flex items-center gap-3">
            <button type="button" className={btn} onClick={() => go(-1)} disabled={i === 0} aria-label="Previous card">
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
            </button>
            <button type="button" className={btn} onClick={() => go(1)} disabled={i === n - 1} aria-label="Next card">
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
