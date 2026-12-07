"use client";
import { useEffect, useRef, useState } from "react";
import { Img } from "@/components/ui/Img";
import { Mascot } from "@/components/site/Mascot";
import type { Img as ImgT } from "@/lib/types";
import type { StackItem } from "./ServiceStack";

/**
 * A text-only card group as one thing at a time: the names down the left, and the chosen one's
 * words in a panel on the right (over a job photo where the page has one, else over the mascot).
 * It steps through the names on its own until the reader touches it. On small screens each name
 * opens under itself. Every word stays in the page.
 */
export function FeatureSwitch({ items, photo }: { items: StackItem[]; photo?: ImgT | null }) {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!auto || items.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setActive((a) => (a + 1) % items.length), 5200);
    return () => clearInterval(t);
  }, [auto, items.length]);
  const choose = (i: number) => { setActive(i); setAuto(false); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const n = (active + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length;
    choose(n);
    wrap.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[n]?.focus();
  };
  const dark = !!photo;
  return (
    <div ref={wrap} className="mt-12 grid gap-8 lg:grid-cols-12 lg:gap-12" onMouseEnter={() => setAuto(false)}>
      <div role="tablist" aria-orientation="vertical" className="border-t border-ink/10 lg:col-span-5" onKeyDown={onKey}>
        {items.map((it, i) => {
          const on = i === active;
          return (
            <div key={it.key} className="border-b border-ink/10">
              <button type="button" role="tab" id={`fs-${it.key}`} aria-selected={on} aria-controls={`fsp-${it.key}`} tabIndex={on ? 0 : -1} onClick={() => choose(i)} onFocus={() => choose(i)} className="group flex w-full items-center gap-5 py-5 text-left sm:py-6">
                <span className={`relative h-9 w-1 shrink-0 overflow-hidden rounded-full ${on ? "bg-lime" : "bg-ink/10 group-hover:bg-ink/25"}`} aria-hidden="true" />
                <span className={`flex-1 font-display text-[clamp(1.2rem,1.05rem+0.6vw,1.55rem)] font-semibold leading-[1.15] tracking-[-0.02em] transition-colors ${on ? "text-ink" : "text-muted group-hover:text-ink"}`}>{it.title}</span>
                <svg viewBox="0 0 24 24" className={`h-5 w-5 shrink-0 transition-transform duration-300 ${on ? "text-lime-ink lg:translate-x-1 rotate-90 lg:rotate-0" : "text-ink/30 lg:-rotate-0"}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </button>
              {(it.text || it.body) && (
                <div className={`pb-6 pl-6 pr-2 text-[15.5px] leading-[1.75] text-muted lg:hidden [&_a]:text-ink [&_a]:underline [&_strong]:text-ink ${on ? "block" : "hidden"}`}>
                  {it.text && <p>{it.text}</p>}
                  {it.body}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="relative hidden min-h-[460px] overflow-hidden rounded-[28px] bg-surface ring-1 ring-line lg:col-span-7 lg:block">
        {photo ? (
          <>
            <Img image={photo} fill loading="lazy" sizes="(min-width: 1024px) 720px, 100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-coal/90 via-coal/40 to-coal/5" aria-hidden="true" />
          </>
        ) : (
          <Mascot mono className="pointer-events-none absolute -right-12 -top-10 h-[115%] w-auto text-ink/[0.05]" />
        )}
        {items.map((it, i) => {
          const on = i === active;
          return (
            <div key={it.key} id={`fsp-${it.key}`} role="tabpanel" aria-labelledby={`fs-${it.key}`} aria-hidden={!on} className={`absolute inset-0 flex flex-col justify-end p-10 transition-opacity duration-500 xl:p-12 ${on ? "opacity-100" : "pointer-events-none opacity-0"}`}>
              <span className="block h-1 w-12 rounded-full bg-lime" aria-hidden="true" />
              <h3 className={`mt-5 font-display text-[clamp(1.6rem,1.3rem+1vw,2.2rem)] font-semibold leading-[1.08] tracking-[-0.025em] ${dark ? "text-white" : "text-ink"}`}>{it.title}</h3>
              {(it.text || it.body) && (
                <div className={`mt-4 max-w-xl text-[16px] leading-[1.75] ${dark ? "text-white/80 [&_a]:text-white [&_strong]:text-white" : "text-muted [&_a]:text-ink [&_strong]:text-ink"} [&_a]:underline`}>
                  {it.text && <p>{it.text}</p>}
                  {it.body}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
