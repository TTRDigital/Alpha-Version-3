"use client";

import { useEffect, useRef, useState } from "react";

export type Reason = { key: string; title: string; text?: string; body?: React.ReactNode };

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Reasons as a checklist that ticks itself as the page scrolls: each reason's circle fills with a
 * lime check once it passes the middle of the screen, and the ring beside the list counts them.
 */
export function WhyChecklist({ items, head }: { items: Reason[]; head: React.ReactNode }) {
  const [done, setDone] = useState(0);
  const rows = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    let queued = false;
    const run = () => {
      queued = false;
      const line = window.innerHeight * 0.62;
      setDone(rows.current.filter((el) => el && el.getBoundingClientRect().top < line).length);
    };
    const on = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
    run();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, [items.length]);

  const r = 88;
  const c = 2 * Math.PI * r;
  return (
    <div className="container-x grid gap-10 py-20 sm:py-24 lg:grid-cols-12 lg:gap-14">
      <div className="lg:col-span-5">
        {/* Pinned only as long as the list beside it scrolls; the heading and the ring together always fit the window */}
        <div className="lg:sticky lg:top-[max(6.5rem,calc(50vh-15rem))]">
          {head}
          <div className="relative mt-8 hidden h-[180px] w-[180px] lg:block" aria-hidden="true">
            <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
              <circle cx="100" cy="100" r={r} fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="6" />
              <circle cx="100" cy="100" r={r} fill="none" stroke="var(--color-lime)" strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - done / Math.max(1, items.length))} className="transition-[stroke-dashoffset] duration-700 ease-out" />
            </svg>
            <p className="absolute inset-0 flex flex-col items-center justify-center font-display font-semibold tracking-[-0.04em] text-white">
              <span className="text-[3.4rem] leading-none">{pad(done)}</span>
              <span className="mt-1 text-[14px] tracking-[0.04em] text-white/75">/ {pad(items.length)}</span>
            </p>
          </div>
        </div>
      </div>
      <ol className="grid gap-1.5 lg:col-span-7 lg:self-center">
        {items.map((it, i) => {
          const on = i < done;
          const current = i === done - 1;
          return (
            <li key={it.key} ref={(el) => { rows.current[i] = el; }} className={`grid grid-cols-[2.25rem_1fr] gap-x-4 rounded-[18px] px-5 py-4 transition-[background-color,opacity] duration-500 sm:px-6 sm:py-5 ${current ? "bg-white/[0.07]" : ""} ${on ? "opacity-100" : "opacity-60"}`}>
              <span className={`mt-0.5 flex h-7 w-7 items-center justify-center rounded-full transition-colors duration-500 ${on ? "bg-lime text-coal" : "ring-[1.5px] ring-white/40"}`} aria-hidden="true">
                <svg viewBox="0 0 16 16" className={`h-3.5 w-3.5 transition-opacity duration-300 ${on ? "opacity-100" : "opacity-0"}`} fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M3 8.5l3 3 7-7" /></svg>
              </span>
              <div>
                <h3 className="font-display text-[clamp(1.15rem,1.05rem+0.5vw,1.45rem)] font-semibold leading-tight tracking-[-0.02em] text-white">{it.title}</h3>
                {it.text && <p className="mt-1.5 max-w-xl text-[15px] leading-[1.65] text-white/70">{it.text}</p>}
                {it.body && <div className="mt-1.5 max-w-xl text-[15px] leading-[1.65] text-white/70 [&_a]:text-white [&_a]:underline [&_strong]:text-white">{it.body}</div>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
