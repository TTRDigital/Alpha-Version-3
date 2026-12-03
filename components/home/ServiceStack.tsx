import Link from "next/link";
import type { Img as ImgT } from "@/lib/types";
import { Img } from "@/components/ui/Img";

export type StackItem = { key: string; title: string; text?: string; body?: React.ReactNode; href?: string; img?: ImgT | null };
export type StackGroup = { key: string; heading: React.ReactNode; intro?: React.ReactNode; buttons?: React.ReactNode; items: StackItem[] };

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Services as flash cards that pile up as the page scrolls: each card sticks a little lower than
 * the one before, so the next card slides up over it. A card is a job photo with its number,
 * name, and its text in a frosted panel. Card height is set so the whole pile always fits the
 * window. Pure CSS (no script); every word is in the page.
 */
export function ServiceStack({ groups }: { groups: StackGroup[] }) {
  const total = groups.reduce((t, g) => t + g.items.length, 0);
  let n = 0;
  return (
    <div className="grid gap-24 py-24 sm:py-32">
      {groups.map((g) => (
        <div key={g.key} className="container-x">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-12">
            <div className="lg:col-span-6" data-reveal="">{g.heading}</div>
            {(g.intro || g.buttons) && (
              <div className="lg:col-span-6 lg:pt-2" data-reveal="" style={{ "--d": 1 } as React.CSSProperties}>
                {g.intro && <div className="text-[15.5px] leading-[1.75] text-muted">{g.intro}</div>}
                {g.buttons && <div className={g.intro ? "mt-6" : ""}>{g.buttons}</div>}
              </div>
            )}
          </div>
          {g.items.filter((x) => x.img).length * 2 < g.items.length ? (
            <ol className={`mt-12 grid gap-4 sm:grid-cols-2 ${g.items.length % 3 === 0 || g.items.length > 4 ? "lg:grid-cols-3" : ""}`}>
              {g.items.map((it, i) => {
                const num = ++n;
                return (
                  <li key={it.key} data-reveal="" style={{ "--d": i % 3 } as React.CSSProperties} className="group flex flex-col rounded-[22px] bg-surface p-6 shadow-[var(--shadow-card)] ring-1 ring-line/80 transition-transform duration-500 hover:-translate-y-1 sm:p-8">
                    <span className="font-display text-[2.6rem] font-semibold leading-none tracking-[-0.05em] text-lime-ink" aria-hidden="true">{pad(num)}</span>
                    <h3 className="mt-6 font-display text-[1.3rem] font-semibold leading-[1.2] tracking-[-0.02em] text-ink">{it.title}</h3>
                    <div className="mt-3 line-clamp-5 text-[15px] leading-[1.7] text-muted [&_a]:text-ink [&_a]:underline [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-5">
                      {it.text && <p>{it.text}</p>}
                      {it.body}
                    </div>
                    {it.href && (
                      <div className="mt-auto pt-5">
                        <Link href={it.href} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-lime text-coal transition-transform group-hover:translate-x-1" aria-label={it.title}>
                          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                        </Link>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          ) : (
          <ol className="stack mt-12" style={{ "--n": g.items.length } as React.CSSProperties}>
            {g.items.map((it, i) => {
              const num = ++n;
              return (
                <li key={it.key} className="stack-item" style={{ "--i": i } as React.CSSProperties}>
                  {it.img ? (
                    <article className="stack-card relative isolate flex flex-col justify-start overflow-hidden rounded-[26px] bg-basalt text-white shadow-[0_-20px_50px_-30px_rgb(16_20_24/0.55),0_30px_60px_-34px_rgb(16_20_24/0.6)] ring-1 ring-white/10">
                      {/* Not lazy: Safari does not lazy-load reliably inside pinned cards */}
                      <Img image={it.img} fill loading="eager" fetchPriority="low" sizes="(min-width: 1280px) 1200px, 100vw" className="-z-20 object-cover" />
                      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#121619]/95 via-[#121619]/55 to-transparent lg:bg-gradient-to-r lg:from-[#121619]/92 lg:via-[#121619]/55 lg:to-[#121619]/10" aria-hidden="true" />
                      <CardBody it={it} num={num} total={total} dark />
                    </article>
                  ) : (
                    // No job photo shows this service: a light card with a large number instead of an empty dark slab
                    <article className="stack-card relative isolate flex flex-col justify-start overflow-hidden rounded-[26px] bg-surface text-ink shadow-[0_-20px_50px_-30px_rgb(16_20_24/0.35),0_30px_60px_-34px_rgb(16_20_24/0.45)] ring-1 ring-line">
                      <div className="absolute -bottom-20 -right-10 -z-10 h-72 w-72 rounded-full bg-lime/25 blur-3xl" aria-hidden="true" />
                      <p className="absolute bottom-4 right-6 -z-10 font-display text-[clamp(6rem,4rem+8vw,11rem)] font-semibold leading-none tracking-[-0.06em] text-transparent [-webkit-text-stroke:1.5px_rgb(50_205_50/0.35)]" aria-hidden="true">{pad(num)}</p>
                      <CardBody it={it} num={num} total={total} />
                    </article>
                  )}
                </li>
              );
            })}
          </ol>
          )}
        </div>
      ))}
    </div>
  );
}

function CardBody({ it, num, total, dark = false }: { it: StackItem; num: number; total: number; dark?: boolean }) {
  return (
    <div className="grid gap-4 p-5 sm:gap-5 sm:p-8 lg:grid-cols-12 lg:items-start lg:gap-10 lg:p-12">
      <div className="lg:col-span-6">
        <p className={`flex items-center gap-3 font-display text-[12px] font-semibold tracking-[0.18em] ${dark ? "text-lime-light" : "text-lime-ink"}`} aria-hidden="true">
          <span className={`h-px w-6 ${dark ? "bg-lime-light/70" : "bg-lime-ink/60"}`} />{pad(num)} / {pad(total)}
        </p>
        <h3 className="mt-3 font-display text-[clamp(1.5rem,1.15rem+1.6vw,2.7rem)] font-semibold leading-[1.08] tracking-[-0.03em]">{it.title}</h3>
      </div>
      {(it.text || it.body || it.href) && (
        <div className="lg:col-span-5 lg:col-start-8">
          <div className={`rounded-[18px] p-4 sm:p-6 ${dark ? "bg-[#121619]/60 ring-1 ring-white/15 backdrop-blur-md" : "bg-paper ring-1 ring-line"}`}>
            <div className={`line-clamp-4 text-[14.5px] leading-[1.65] [&_li]:mt-0.5 [&_ul]:list-disc [&_ul]:pl-5 ${dark ? "text-white/90 [&_a]:text-white [&_a]:underline [&_strong]:text-white" : "text-muted [&_a]:text-ink [&_a]:underline [&_strong]:text-ink"}`}>
              {it.text && <p>{it.text}</p>}
              {it.body}
            </div>
            {it.href && (
              <Link href={it.href} className="mt-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-lime text-coal transition-transform hover:translate-x-1" aria-label={it.title}>
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
