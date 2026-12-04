export type Reason = { key: string; title: string; text?: string; body?: React.ReactNode };

/**
 * Reasons as a compact grid of cards with a lime check each. The heading takes the first cell of
 * the grid, so the section is only as tall as its cards: nothing is pinned, nothing fades.
 */
export function WhyChecklist({ items, head }: { items: Reason[]; head: React.ReactNode }) {
  return (
    <div className="container-x py-24 sm:py-28">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col justify-center pb-6 pr-4 lg:pb-0 lg:pr-12" data-reveal="">{head}</div>
        {items.map((it, i) => (
          <article key={it.key} className="flex gap-4 rounded-[20px] bg-white/[0.05] p-6 ring-1 ring-white/10 transition-colors hover:bg-white/[0.08] sm:p-7" data-reveal="" style={{ "--d": (i + 1) % 2 } as React.CSSProperties}>
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-lime text-coal" aria-hidden="true">
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M3 8.5l3 3 7-7" /></svg>
            </span>
            <div>
              <h3 className="font-display text-[clamp(1.1rem,1.05rem+0.3vw,1.3rem)] font-semibold leading-tight tracking-[-0.02em] text-white">{it.title}</h3>
              {it.text && <p className="mt-2 text-[15px] leading-[1.7] text-white/70">{it.text}</p>}
              {it.body && <div className="mt-2 text-[15px] leading-[1.7] text-white/70 [&_a]:text-white [&_a]:underline [&_strong]:text-white">{it.body}</div>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
