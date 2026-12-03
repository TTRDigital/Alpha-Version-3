import type { Atom, BoxAtom, ButtonAtom, HeadingAtom, Img as ImgT, ListAtom } from "@/lib/types";
import { RichText } from "@/components/blocks/RichText";
import { Img } from "@/components/ui/Img";
import { ClampText } from "@/components/ui/ClampText";
import { Buttons, Heading, PhoneLink, SmartLink, hasLink, isPhoneBox } from "./atoms";

/**
 * Story cards: a full-width job photo with the section's words over it and its list in a glass
 * panel, as on the ORA reference. Consecutive cards pin under the header and stack as the page
 * scrolls ("flash cards"). Every word stays in the page; long text opens with "Read more".
 */

const words = (atoms: unknown[]) => JSON.stringify(atoms).match(/"text":"([^"]*)"/g)?.join(" ").split(/\s+/).length || 0;

/** A list's items as check rows in the glass panel. */
export function PanelList({ a }: { a: ListAtom }) {
  // Many short items (towns, service links): two columns of small chips
  const chips = a.items.length > 7 && words(a.items as never) / a.items.length <= 5;
  return (
    <ul className={chips ? "grid grid-cols-2 gap-2" : "grid gap-2.5"}>
      {a.items.map((it) => (
        <li key={it._key} className={`flex gap-3 rounded-[12px] bg-white/[0.06] ring-1 ring-white/10 ${chips ? "px-3 py-2 text-[13px] leading-[1.5] text-white/85" : "px-4 py-3 text-[14px] leading-[1.6] text-white/85"}`}>
          <span className="mt-[3px] flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-lime text-coal" aria-hidden="true">
            <svg viewBox="0 0 16 16" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M3 8.5l3 3 7-7" /></svg>
          </span>
          <div className="[&_a]:underline [&_a]:underline-offset-4 [&_p]:inline [&_strong]:font-semibold [&_strong]:text-white">
            {it.href && !hasLink(it.body) ? <SmartLink href={it.href}><RichText plain value={it.body} /></SmartLink> : <RichText plain value={it.body} />}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Text atoms (opening text and any sub-headings) as one block that opens with "Read more". */
function BodyText({ atoms, lines }: { atoms: Atom[]; lines: number }) {
  if (!atoms.length) return null;
  return (
    <ClampText lines={lines} dark className="mt-6 text-[15.5px] leading-[1.85] text-white/80">
      {atoms.map((a) =>
        a._type === "rt" ? (
          <RichText key={a._key} value={a.body} plain className="[&_a]:text-white [&_a]:underline [&_a]:underline-offset-4 [&_p+p]:mt-3 [&_strong]:text-white [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5" />
        ) : a._type === "hdg" ? (
          <Heading key={a._key} a={a} dark className={a.level < 5 ? "mt-5 mb-2 !font-sans !text-[15.5px] !font-semibold !leading-snug text-white" : "mt-5 mb-2"} />
        ) : null,
      )}
    </ClampText>
  );
}

type CardProps = { atoms: Atom[]; img: ImgT | null; i: number; id?: string; sticky: boolean; context?: string };

export function StoryCard({ atoms, img, i, id, sticky, context }: CardProps) {
  // Leading headings (eyebrow + title), then the body, the list(s) and the buttons
  let k = 0;
  while (k < atoms.length && atoms[k]._type === "hdg") k++;
  const heads = atoms.slice(0, k) as HeadingAtom[];
  const rest = atoms.slice(k);
  const lists = rest.filter((a): a is ListAtom => a._type === "list");
  const body = rest.filter((a) => a._type === "rt" || a._type === "hdg");
  const buttons = rest.filter((a): a is ButtonAtom => a._type === "btn");
  const phone = rest.find((a) => isPhoneBox(a)) as BoxAtom | undefined;
  const panel = lists.length > 0;
  return (
    <section
      id={id}
      style={{ "--i": i } as React.CSSProperties}
      className={`scroll-mt-28 ${sticky ? "pin:sticky pin:[top:calc(96px+var(--i)*16px)] has-[[data-open=true]]:!static" : ""} mb-6 last:mb-0 md:mb-10`}
    >
      <article className={`relative isolate flex overflow-hidden rounded-[28px] bg-basalt text-white shadow-[0_30px_60px_-30px_rgb(28_31_26/0.6)] ${img ? "min-h-[560px] lg:min-h-[580px]" : ""}`}>
        {img ? (
          <>
            <Img image={img} fill loading="lazy" sizes="(min-width: 1280px) 1200px, 100vw" className="-z-20 object-cover" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-b from-basalt/20 via-basalt/80 to-basalt lg:bg-gradient-to-r lg:from-basalt/90 lg:via-basalt/60 lg:to-basalt/5" aria-hidden="true" />
          </>
        ) : (
          // No photo that shows this subject: a plain dark card with a soft lime glow
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_100%_0%,rgb(50_205_50/0.16),transparent_55%)]" aria-hidden="true" />
        )}
        <div className={`grid w-full gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:gap-10 lg:p-14 ${img ? "content-end pt-52 sm:pt-64 lg:items-end" : "content-start lg:items-start"}`}>
          <div className={panel ? "lg:col-span-6" : "lg:col-span-7"}>
            <span className="mb-7 block h-px w-12 bg-white/50" aria-hidden="true" />
            {heads.map((h) => <Heading key={h._key} a={h} dark className={h.level < 5 ? "!text-[clamp(1.75rem,1.4rem+1.3vw,2.6rem)] !leading-[1.12] text-white [&+h2]:mt-3 [&+h3]:mt-3" : "mb-5"} />)}
            <BodyText atoms={body} lines={panel ? 5 : 6} />
            {(buttons.length > 0 || phone) && (
              <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
                {buttons.length > 0 && <Buttons items={buttons} dark context={context} />}
                {phone && <PhoneLink a={phone} dark />}
              </div>
            )}
          </div>
          {panel && (
            <div className="lg:col-span-5 lg:col-start-8">
              <div className="rounded-[20px] bg-basalt/55 p-4 ring-1 ring-white/15 backdrop-blur-md sm:p-5">
                <div className="grid gap-4">{lists.map((l) => <PanelList key={l._key} a={l} />)}</div>
              </div>
            </div>
          )}
        </div>
      </article>
    </section>
  );
}

/** Whether a card's words fit in a pinned card (longer ones scroll normally). */
export const fitsPinned = (atoms: Atom[]) => {
  const lists = atoms.filter((a): a is ListAtom => a._type === "list");
  const items = lists.reduce((n, l) => n + l.items.length, 0);
  const short = lists.every((l) => l.items.length > 7 && words(l.items) / l.items.length <= 5);
  return (items <= 7 && words(lists) <= 120) || (short && items <= 16);
};

/** Boxes (steps, highlights) as pinned photo cards: number, title and text over the photo. */
export function BoxStack({ items, photos }: { items: BoxAtom[]; photos: (ImgT | null)[] }) {
  return (
    <ol>
      {items.map((b, i) => {
        const img = photos[i];
        const inner = (
          <article className="relative isolate flex min-h-[440px] items-end overflow-hidden rounded-[28px] bg-basalt text-white shadow-[0_30px_60px_-30px_rgb(28_31_26/0.6)] lg:min-h-[480px]">
            {img && <Img image={img} fill loading="lazy" sizes="(min-width: 1280px) 1200px, 100vw" className="-z-20 object-cover transition-transform duration-700 group-hover:scale-[1.02]" />}
            <div className="absolute inset-0 -z-10 bg-gradient-to-b from-basalt/10 via-basalt/60 to-basalt/95 lg:bg-gradient-to-r lg:from-basalt/90 lg:via-basalt/45 lg:to-transparent" aria-hidden="true" />
            <div className="grid w-full gap-6 p-6 sm:p-10 lg:grid-cols-12 lg:p-14">
              <div className="lg:col-span-6">
                <span className="font-display text-[3.25rem] leading-none text-lime-light/90" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                {b.title && <h3 className="mt-5 font-display text-[clamp(1.6rem,1.35rem+1vw,2.3rem)] leading-[1.15] text-white">{b.title}</h3>}
                {b.text && <ClampText lines={4} dark className="mt-4 text-[15.5px] leading-[1.8] text-white/80"><p>{b.text}</p></ClampText>}
                {!!b.body?.length && <ClampText lines={4} dark className="mt-4 text-[15px] leading-[1.75] text-white/80"><RichText value={b.body} plain className="[&_li]:relative [&_li]:pl-4 [&_li]:before:absolute [&_li]:before:left-0 [&_li]:before:top-[0.8em] [&_li]:before:h-px [&_li]:before:w-2.5 [&_li]:before:bg-lime-light [&_strong]:text-white [&_ul]:mt-2 [&_ul]:grid [&_ul]:gap-1" /></ClampText>}
              </div>
            </div>
          </article>
        );
        return (
          <li key={b._key} style={{ "--i": i } as React.CSSProperties} className="mb-6 last:mb-0 md:mb-10 pin:sticky pin:[top:calc(96px+var(--i)*16px)] has-[[data-open=true]]:!static">
            {b.href ? <SmartLink href={b.href} className="group block">{inner}</SmartLink> : inner}
          </li>
        );
      })}
    </ol>
  );
}

/** Sub-topics (an H3 with its text) as photo cards in a grid. */
export function SubCards({ groups, photos }: { groups: { head: HeadingAtom; body: Atom[] }[]; photos: (ImgT | null)[] }) {
  const cols = groups.length === 3 || groups.length >= 5 ? "md:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-2";
  return (
    <div className={`grid gap-5 ${cols}`}>
      {groups.map((g, i) => (
        <article key={g.head._key} data-reveal="" style={{ "--d": i % 3 } as React.CSSProperties} className="card flex flex-col overflow-hidden">
          {photos[i] ? <div data-unveil="" className="relative aspect-[16/10] bg-mist"><Img image={photos[i]!} fill loading="lazy" sizes="(min-width: 1024px) 420px, (min-width: 768px) 50vw, 100vw" className="object-cover" /></div> : <span className="block px-6 pt-7 font-display text-[3rem] leading-none text-lime-ink sm:px-8" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>}
          <div className="flex flex-1 flex-col p-6 sm:p-8">
            <Heading a={g.head} className="h-sm text-ink" />
            {(() => {
              const text = g.body.map((a) => a._type === "rt" ? <RichText key={a._key} value={a.body} plain className="[&_a]:text-ink [&_a]:underline [&_p+p]:mt-3 [&_strong]:text-ink" /> : null);
              // With its own "Read More" link the card shows a few lines only (all words stay in the page); otherwise it opens in place
              return g.body.some((a) => a._type === "btn")
                ? <div className="mt-3 line-clamp-4 text-[15px] leading-[1.8] text-muted">{text}</div>
                : <ClampText lines={4} className="mt-3 text-[15px] leading-[1.8] text-muted">{text}</ClampText>;
            })()}
            {g.body.some((a) => a._type === "btn") && <div className="mt-auto pt-5"><Buttons items={g.body.filter((a): a is ButtonAtom => a._type === "btn")} context={g.head.text} /></div>}
          </div>
        </article>
      ))}
    </div>
  );
}

/** Splits a section's atoms into its opening part and its H3/H4 sub-topics (heading + text). */
export function subGroups(atoms: Atom[]): { lead: Atom[]; groups: { head: HeadingAtom; body: Atom[] }[]; tail: Atom[] } | null {
  const isSub = (a: Atom, j: number) => a._type === "hdg" && a.level >= 3 && a.level <= 4 && atoms[j + 1]?._type === "rt";
  const first = atoms.findIndex(isSub);
  if (first < 0) return null;
  const lead = atoms.slice(0, first);
  const groups: { head: HeadingAtom; body: Atom[] }[] = [];
  const tail: Atom[] = [];
  for (let j = first; j < atoms.length; j++) {
    const a = atoms[j];
    // A sub-topic's own text and its button ("Read More" after each one) stay in its card
    const next = atoms.slice(j + 1).find((x) => x._type !== "btn");
    const ownButton = a._type === "btn" && groups.length && !tail.length && (!next || isSub(next, atoms.indexOf(next)));
    if (isSub(a, j)) groups.push({ head: a as HeadingAtom, body: [] });
    else if ((a._type === "rt" || ownButton) && !tail.length && groups.length) groups[groups.length - 1].body.push(a);
    else if (a._type === "hdg" || a._type === "list") return null; // mixed content: keep the normal layout
    else tail.push(a);
  }
  // Closing paragraphs after the last sub-topic stay with the section, not inside the last card
  const last = groups[groups.length - 1];
  if (last) { const extra = last.body.filter((x, k) => x._type === "rt" && k > 0 && last.body.slice(0, k).some((y) => y._type === "rt")); if (extra.length && groups.length > 1 && groups.slice(0, -1).every((g) => g.body.filter((x) => x._type === "rt").length === 1)) { last.body = last.body.filter((x) => !extra.includes(x)); tail.unshift(...extra); } }
  return groups.length >= 2 ? { lead, groups, tail } : null;
}
