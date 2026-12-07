import Link from "next/link";
import { Img } from "@/components/ui/Img";
import type { StackGroup } from "./ServiceStack";
import { FeatureSwitch } from "./FeatureSwitch";

/**
 * The service pages' first card section: a clean grid of light cards (a job photo on top where
 * one shows the item, the name, the words, an arrow) instead of the home page's stacking pile.
 */
export function ServiceGrid({ groups }: { groups: StackGroup[] }) {
  return (
    <div className="grid gap-24 py-24 sm:py-28">
      {groups.map((g) => {
        const cols = g.items.length <= 2 ? "sm:grid-cols-2" : g.items.length === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2 lg:grid-cols-3";
        // Photos only when most of the cards have one, so the row stays even
        const photos = g.items.filter((it) => it.img).length * 2 >= g.items.length;
        return (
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
            {/* Without photos the group is a lot of words: show one at a time instead of a wall of cards */}
            {!photos ? <FeatureSwitch items={g.items} photo={g.photo} /> : (
            <ul className={`mt-12 grid gap-5 ${cols}`}>
              {g.items.map((it, i) => (
                <li key={it.key} data-reveal="" style={{ "--d": i % 3 } as React.CSSProperties} className="flex flex-col overflow-hidden rounded-[22px] bg-surface ring-1 ring-line shadow-[var(--shadow-card)]">
                  {photos && it.img ? (
                    <div className="relative aspect-[4/3] bg-mist">
                      <Img image={it.img} fill loading="lazy" sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                    </div>
                  ) : (
                    <span className="block h-1.5 bg-lime" aria-hidden="true" />
                  )}
                  <div className="flex flex-1 flex-col p-6 sm:p-7">
                    <h3 className="font-display text-[clamp(1.25rem,1.1rem+0.5vw,1.5rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">{it.title}</h3>
                    {(it.text || it.body) && (
                      <div className="mt-3 line-clamp-3 text-[15px] leading-[1.7] text-muted [&_a]:text-ink [&_a]:underline [&_li]:mt-0.5 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-5">
                        {it.text && <p>{it.text}</p>}
                        {it.body}
                      </div>
                    )}
                    {it.href && (
                      <Link href={it.href} className="mt-5 inline-flex h-10 w-10 items-center justify-center self-start rounded-full bg-lime text-coal transition-transform hover:translate-x-1" aria-label={it.title}>
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * A service page's later card groups: compact ruled rows (name on the left, words on the right,
 * a small photo where one shows the item) so the section is only as tall as its words.
 */
export function ServiceRows({ groups }: { groups: StackGroup[] }) {
  return (
    <div className="grid gap-24 py-24 sm:py-28">
      {groups.map((g) => {
        const photos = g.items.filter((it) => it.img).length * 2 >= g.items.length;
        return (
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
            <ol className="mt-12 border-b border-line">
              {g.items.map((it, i) => (
                <li key={it.key} data-reveal="" style={{ "--d": i % 2 } as React.CSSProperties} className="grid gap-4 border-t border-line py-7 md:grid-cols-12 md:gap-10 md:py-8">
                  <div className="flex items-start gap-5 md:col-span-5">
                    {photos && it.img && (
                      <span className="relative block h-20 w-28 shrink-0 overflow-hidden rounded-[12px] bg-mist ring-1 ring-line" aria-hidden="true">
                        <Img image={{ ...it.img, alt: "" }} fill loading="lazy" sizes="112px" className="object-cover" />
                      </span>
                    )}
                    <h3 className="font-display text-[clamp(1.25rem,1.1rem+0.5vw,1.6rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">{it.title}</h3>
                  </div>
                  <div className="md:col-span-7">
                    {(it.text || it.body) && (
                      <div className="line-clamp-3 text-[15.5px] leading-[1.75] text-muted [&_a]:text-ink [&_a]:underline [&_li]:mt-0.5 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-5">
                        {it.text && <p>{it.text}</p>}
                        {it.body}
                      </div>
                    )}
                    {it.href && (
                      <Link href={it.href} className="mt-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-lime text-coal transition-transform hover:translate-x-1" aria-label={it.title}>
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        );
      })}
    </div>
  );
}
