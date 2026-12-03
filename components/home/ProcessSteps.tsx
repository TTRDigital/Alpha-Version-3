"use client";

import { useEffect, useRef, useState } from "react";

export type Step = { key: string; title: string; text?: string; body?: React.ReactNode };

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Process steps: the list scrolls normally; the step in the middle of the screen is raised as a
 * white card while the others stay quiet, and the pinned card beside the list shows its number,
 * name and progress. Nothing is pinned taller than the window, so nothing is ever cut off.
 */
export function ProcessSteps({ steps, head }: { steps: Step[]; head: React.ReactNode }) {
  const [active, setActive] = useState(0);
  const rows = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i)); }),
      { rootMargin: "-48% 0px -48% 0px" },
    );
    rows.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const cur = steps[active];
  return (
    <div className="container-x py-24 sm:py-32">
      <div className="mx-auto max-w-3xl text-center">{head}</div>
      <div className="mt-14 grid gap-10 lg:mt-20 lg:grid-cols-12 lg:gap-16">
        <div className="hidden lg:col-span-5 lg:block">
          <div className="sticky top-[max(7rem,calc(50vh-15rem))]">
            <div className="relative isolate overflow-hidden rounded-[32px] bg-basalt p-10 text-white shadow-[0_40px_80px_-40px_rgb(20_24_28/0.7)]" aria-hidden="true">
              <div className="absolute inset-0 -z-10 bg-[radial-gradient(90%_70%_at_100%_0%,rgb(50_205_50/0.25),transparent_60%)]" />
              <p className="font-display text-[8rem] font-semibold leading-[0.85] tracking-[-0.06em] text-lime-light">
                <span key={active} className="inline-block animate-[fade-up_0.6s_cubic-bezier(.2,.7,.2,1)_both]">{pad(active + 1)}</span>
              </p>
              <p key={`t${active}`} className="mt-10 min-h-[2.4em] animate-[fade-up_0.6s_cubic-bezier(.2,.7,.2,1)_both] font-display text-[1.9rem] font-semibold leading-[1.15] tracking-[-0.03em]">{cur?.title}</p>
              <div className="mt-10 flex gap-2">
                {steps.map((s, i) => <span key={s.key} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i <= active ? "bg-lime" : "bg-white/20"}`} />)}
              </div>
              <p className="mt-4 font-display text-[13px] font-semibold tracking-[0.04em] text-white/60">{pad(active + 1)} / {pad(steps.length)}</p>
            </div>
          </div>
        </div>
        <ol className="grid gap-3 lg:col-span-7">
          {steps.map((s, i) => {
            const on = i === active;
            return (
              <li
                key={s.key}
                data-i={i}
                ref={(el) => { rows.current[i] = el; }}
                className={`grid grid-cols-[3rem_1fr] gap-x-4 rounded-[22px] p-6 transition-[background-color,box-shadow,opacity] duration-500 sm:grid-cols-[4rem_1fr] sm:p-8 ${on ? "bg-surface opacity-100 shadow-[var(--shadow-card)] ring-1 ring-line/70" : "bg-surface lg:bg-transparent lg:opacity-55 lg:ring-0"}`}
              >
                <span className={`font-display text-[1.5rem] font-semibold leading-none tracking-[-0.03em] transition-colors ${on ? "text-lime-ink" : "text-subtle"}`} aria-hidden="true">{pad(i + 1)}</span>
                <div>
                  <h3 className="font-display text-[clamp(1.2rem,1.1rem+0.5vw,1.5rem)] font-semibold leading-tight tracking-[-0.02em] text-ink">{s.title}</h3>
                  {s.text && <p className="mt-3 text-[15px] leading-[1.75] text-muted">{s.text}</p>}
                  {s.body && <div className="mt-3 text-[15px] leading-[1.75] text-muted">{s.body}</div>}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
