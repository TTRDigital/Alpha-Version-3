"use client";

import { useEffect, useRef, useState } from "react";
import { Mascot } from "@/components/site/Mascot";

export type Step = { key: string; title: string; text?: string; body?: React.ReactNode };

const num = (i: number) => String(i + 1).padStart(2, "0");

/**
 * Process steps: the list scrolls normally; the step in the middle of the screen is raised as a
 * white card while the others stay quiet. The pinned card beside the list carries the wolf from
 * the logo, still, with the number and name of the step you are on. Nothing is pinned taller than the
 * window, so nothing is ever cut off.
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

  return (
    <div className="container-x py-24 sm:py-32">
      <div className="mx-auto max-w-3xl text-center">{head}</div>
      <div className="mt-14 grid gap-10 lg:mt-20 lg:grid-cols-12 lg:gap-16">
        <div className="hidden lg:col-span-5 lg:block">
          {/* Pinned under the header; the card is never taller than the window less the header, so its caption always shows */}
          <div className="sticky top-[6.5rem]">
            <div className="relative isolate flex h-[min(calc(100svh-8.5rem),640px)] flex-col justify-between overflow-hidden rounded-[32px] bg-basalt p-8 text-white shadow-[0_40px_80px_-40px_rgb(20_24_28/0.7)]" aria-hidden="true">
              <div className="absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_42%,rgb(50_205_50/0.16),transparent_70%)]" />
              <p key={`n${active}`} className="relative animate-[fade-up_0.6s_cubic-bezier(.2,.7,.2,1)_both] font-sans text-[12px] font-semibold uppercase tracking-[0.22em] text-lime-light">Step {num(active)} of {num(steps.length - 1)}</p>
              <div className="relative flex flex-1 items-center justify-center">
                <Mascot className="h-[46%] max-h-[260px] w-auto text-white drop-shadow-[0_20px_40px_rgb(0_0_0/0.5)]" />
              </div>
              <div className="relative">
                <p key={`t${active}`} className="animate-[fade-up_0.6s_cubic-bezier(.2,.7,.2,1)_both] font-display text-[1.6rem] font-semibold leading-[1.15] tracking-[-0.03em]">{steps[active]?.title}</p>
                <div className="mt-5 flex gap-2">
                  {steps.map((s, i) => <span key={s.key} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i <= active ? "bg-lime" : "bg-white/25"}`} />)}
                </div>
              </div>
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
                className={`grid grid-cols-[3.25rem_1fr] gap-x-5 rounded-[22px] p-5 transition-[background-color,box-shadow,opacity] duration-500 sm:p-6 ${on ? "bg-surface opacity-100 shadow-[var(--shadow-card)] ring-1 ring-line/70" : "bg-surface lg:bg-transparent lg:opacity-55 lg:ring-0"}`}
              >
                <span className={`flex h-[3.25rem] w-[3.25rem] items-center justify-center rounded-full font-display text-[15px] font-semibold tracking-[-0.02em] transition-colors duration-500 ${on ? "bg-ink text-lime" : "bg-mist text-ink ring-1 ring-line"}`} aria-hidden="true">{num(i)}</span>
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
