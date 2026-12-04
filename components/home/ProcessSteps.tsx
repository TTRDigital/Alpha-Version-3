"use client";

import { useEffect, useRef, useState } from "react";
import type { Img as ImgT } from "@/lib/types";
import { Img } from "@/components/ui/Img";

export type Step = { key: string; title: string; text?: string; body?: React.ReactNode; img?: ImgT | null };

/**
 * Process steps: the list scrolls normally; the step in the middle of the screen is raised as a
 * white card while the others stay quiet, and the pinned frame beside the list shows a real job
 * photo of that step (site visit, layout, materials, build, finished work). Nothing is pinned
 * taller than the window, so nothing is ever cut off.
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

  const withPhotos = steps.some((s) => s.img);
  return (
    <div className="container-x py-24 sm:py-32">
      <div className="mx-auto max-w-3xl text-center">{head}</div>
      <div className="mt-14 grid gap-10 lg:mt-20 lg:grid-cols-12 lg:gap-16">
        {withPhotos && (
          <div className="hidden lg:col-span-5 lg:block">
            {/* Pinned under the header; the frame is never taller than the window less the header, so its caption always shows */}
            <div className="sticky top-[6.5rem]">
              <div className="relative isolate h-[min(calc(100svh-8.5rem),640px)] overflow-hidden rounded-[32px] bg-basalt shadow-[0_40px_80px_-40px_rgb(20_24_28/0.7)]" aria-hidden="true">
                {steps.map((s, i) => s.img && (
                  <Img key={s.key} image={{ ...s.img, alt: "" }} fill loading={i === 0 ? "eager" : "lazy"} sizes="(min-width: 1024px) 40vw, 0px" className={`object-cover transition-opacity duration-700 ease-out ${i === active ? "opacity-100" : "opacity-0"}`} />
                ))}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#121619]/85 to-transparent p-8 pt-24 text-white">
                  <p key={`t${active}`} className="animate-[fade-up_0.6s_cubic-bezier(.2,.7,.2,1)_both] font-display text-[1.6rem] font-semibold leading-[1.15] tracking-[-0.03em]">{steps[active]?.title}</p>
                  <div className="mt-5 flex gap-2">
                    {steps.map((s, i) => <span key={s.key} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i <= active ? "bg-lime" : "bg-white/25"}`} />)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        <ol className={`grid gap-3 ${withPhotos ? "lg:col-span-7" : "mx-auto w-full max-w-3xl lg:col-span-12"}`}>
          {steps.map((s, i) => {
            const on = i === active;
            return (
              <li
                key={s.key}
                data-i={i}
                ref={(el) => { rows.current[i] = el; }}
                className={`grid gap-x-5 rounded-[22px] p-5 transition-[background-color,box-shadow,opacity] duration-500 sm:p-6 ${s.img ? "grid-cols-[5.5rem_1fr] sm:grid-cols-[7rem_1fr]" : "grid-cols-1"} ${on ? "bg-surface opacity-100 shadow-[var(--shadow-card)] ring-1 ring-line/70" : "bg-surface lg:bg-transparent lg:opacity-55 lg:ring-0"}`}
              >
                {s.img && (
                  <span className="relative block aspect-square overflow-hidden rounded-[14px] bg-mist ring-1 ring-line" aria-hidden="true">
                    <Img image={{ ...s.img, alt: "" }} fill loading="lazy" sizes="112px" className="object-cover" />
                  </span>
                )}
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
