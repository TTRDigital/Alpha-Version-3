import Link from "next/link";
import type { Img as ImgT } from "@/lib/types";
import { Img } from "@/components/ui/Img";
import { EagerAfterLoad } from "@/components/ui/EagerAfterLoad";

export type StackItem = { key: string; title: string; text?: string; body?: React.ReactNode; href?: string; img?: ImgT | null };
export type StackGroup = { key: string; heading: React.ReactNode; intro?: React.ReactNode; buttons?: React.ReactNode; items: StackItem[]; photo?: ImgT | null };

/**
 * Services as flash cards that pile up as the page scrolls: each card sticks a little lower than
 * the one before, so the next card slides up over it. A card is a job photo with the service's
 * name and its text in a frosted panel. Card height is set so the whole pile always fits the
 * window. Pure CSS (no script); every word is in the page.
 */
export function ServiceStack({ groups }: { groups: StackGroup[] }) {
  return (
    <div className="grid gap-24 py-24 sm:py-32">
      <EagerAfterLoad />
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
          <ol className="stack mt-12" style={{ "--n": g.items.length } as React.CSSProperties}>
            {g.items.map((it, i) => (
                <li key={it.key} className="stack-item" style={{ "--i": i } as React.CSSProperties}>
                  {it.img ? (
                    <article className="stack-card relative isolate flex flex-col justify-start overflow-hidden rounded-[26px] bg-basalt text-white shadow-[0_-20px_50px_-30px_rgb(16_20_24/0.55),0_30px_60px_-34px_rgb(16_20_24/0.6)] ring-1 ring-white/10">
                      {/* Fetched as soon as the page has loaded (Safari does not lazy-load reliably inside pinned cards),
                          but not before, so they never slow down the banner */}
                      <Img image={it.img} fill loading="lazy" data-eager-after-load="" fetchPriority="low" sizes="(min-width: 1280px) 1200px, 100vw" className="-z-20 object-cover" />
                      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#121619]/95 via-[#121619]/55 to-transparent lg:bg-gradient-to-r lg:from-[#121619]/92 lg:via-[#121619]/55 lg:to-[#121619]/10" aria-hidden="true" />
                      <CardBody it={it} dark />
                    </article>
                  ) : (
                    // No job photo shows this service: a light card with a large number instead of an empty dark slab
                    <article className="stack-card relative isolate flex flex-col justify-start overflow-hidden rounded-[26px] bg-surface text-ink shadow-[0_-20px_50px_-30px_rgb(16_20_24/0.35),0_30px_60px_-34px_rgb(16_20_24/0.45)] ring-1 ring-line">
                      <div className="absolute -bottom-20 -right-10 -z-10 h-72 w-72 rounded-full bg-lime/25 blur-3xl" aria-hidden="true" />
                      <CardBody it={it} />
                    </article>
                  )}
                </li>
              ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

function CardBody({ it, dark = false }: { it: StackItem; dark?: boolean }) {
  return (
    <div className="grid gap-4 p-5 sm:gap-5 sm:p-8 lg:grid-cols-12 lg:items-start lg:gap-10 lg:p-12">
      <div className="lg:col-span-6">
        <span className="block h-1 w-10 rounded-full bg-lime" aria-hidden="true" />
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
