import type { Atom, BeforeAfterAtom, BoxAtom, ButtonAtom, GalleryAtom, HeadingAtom, Img as ImgT, ListAtom, ReviewsAtom, Section, SiteSettings } from "@/lib/types";
import { RichText } from "@/components/blocks/RichText";
import { Img } from "@/components/ui/Img";
import { ClampText } from "@/components/ui/ClampText";
import { Words } from "@/components/ui/Words";
import { ScrollVar } from "@/components/motion/ScrollVar";
import { Buttons, GoogleG, Heading, PhoneLink, SmartLink, Video, featureItems, hasLink, isPhoneBox } from "@/components/page/atoms";
import { Sections, Stack, layoutOf, splitSections } from "@/components/page/Sections";
import { PanelList, subGroups } from "@/components/page/stories";
import { ALL_LABELS, isAbstract, labelsOf, overridePhoto, photoTagFor, textMentions, type Picker } from "@/lib/photos";
import { ServiceGrid, ServiceRows } from "./ServiceGrid";
import { ServiceStack, type StackGroup as PanelGroup } from "./ServiceStack";
import { ProcessSteps } from "./ProcessSteps";
import { WhyChecklist } from "./WhyChecklist";
import { HorizontalGallery } from "./HorizontalGallery";
import { BeforeAfter } from "@/components/ui/BeforeAfter";
import { Carousel } from "@/components/ui/Carousel";

/**
 * Section designs shared by every page (home first): a scroll-lit statement, the flash cards
 * of services that pile up on scroll, the process list, a dark reasons band, the project strip, a large
 * before-and-after, a moving reviews strip and photo bands. Which design a section gets depends
 * on its blocks. All of the live words, headings and links stay on the page.
 */

/** The section's own title (not eyebrows), used to find a matching photo. */
const mainHeading = (atoms: Atom[]) => (atoms.find((a) => a._type === "hdg" && a.level <= 4) as HeadingAtom | undefined)?.text || "";
const hText = (atoms: Atom[]) => atoms.filter((a): a is HeadingAtom => a._type === "hdg").map((a) => a.text).join(" ");

/** A heading whose words rise into place when it comes into view (the last word of a main heading in the italic serif). */
export function SplitHeading({ a, className = "", onLoad = false, accent = true }: { a: HeadingAtom; className?: string; onLoad?: boolean; accent?: boolean }) {
  const level = Math.min(Math.max(a.level || 2, 1), 6);
  const Tag = `h${level}` as "h2";
  return <Tag className={`${onLoad ? "split-load" : "split"} ${className}`} data-split={onLoad ? undefined : ""}><Words text={a.text} level={level} accent={accent} /></Tag>;
}

/** Plain words of a text block, if it has no links or styling (so it can be lit word by word). */
export function plainWords(a: Atom): string[] | null {
  if (a._type !== "rt") return null;
  const blocks = a.body as { _type: string; markDefs?: unknown[]; children?: { text?: string; marks?: string[] }[] }[];
  if (blocks.length !== 1 || blocks[0]._type !== "block" || (blocks[0].markDefs || []).length) return null;
  if ((blocks[0].children || []).some((c) => (c.marks || []).length)) return null;
  return (blocks[0].children || []).map((c) => c.text || "").join("").split(/\s+/).filter(Boolean);
}


/* ---------- 1. crew reel in a phone frame, the words beside it ---------- */
/** A section that is the crew reel with its words (the home page's opening section). */
export const isIntroReel = (s: Section) => layoutOf(s, false) === "split" && s.atoms.some((a) => a._type === "video") && s.atoms.every((a) => ["hdg", "rt", "btn", "video"].includes(a._type));

function IntroReel({ s, light = false }: { s: Section; light?: boolean }) {
  const video = s.atoms.find((a) => a._type === "video");
  const heads = s.atoms.filter((a): a is HeadingAtom => a._type === "hdg");
  const rts = s.atoms.filter((a) => a._type === "rt");
  const btns = s.atoms.filter((a): a is ButtonAtom => a._type === "btn");
  return (
    // Light: the sand opening section under the banner's white torn edge (the quote card hangs into its top)
    <section id={s.anchor} className={`relative overflow-hidden ${light ? "theme-light !bg-[#ffffff]" : "bg-paper"}`}>
      <div className={`container-x grid items-center gap-14 lg:grid-cols-12 lg:gap-20 ${light ? "pb-20 pt-20 sm:pb-24 lg:pt-28" : "py-24 sm:py-32"}`}>
        {video && video._type === "video" && (
          <div className="reel-frame relative order-2 lg:order-1 lg:col-span-5">
            <ScrollVar name="--rv" from={0} to={0.45} />
            <div className="absolute left-1/2 top-1/2 -z-0 h-[80%] w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime/25 blur-3xl" aria-hidden="true" />
            <div className="relative mx-auto w-full max-w-[330px] rounded-[48px] bg-[#0f1512] p-[10px] shadow-[0_50px_90px_-40px_rgb(20_24_28/0.7)]">
              <div className="overflow-hidden rounded-[38px] [&_.media]:!rounded-none [&_.media]:!shadow-none">
                <Video url={video.url} className="!aspect-[9/17] w-full" />
              </div>
            </div>
          </div>
        )}
        <div className="order-1 lg:order-2 lg:col-span-7">
          {heads.map((h) => <SplitHeading key={h._key} a={h} className="h-xl max-w-2xl text-ink" />)}
          {rts.length > 0 && (
            <ClampText lines={4} className="mt-8 max-w-xl text-[17px] leading-[1.75] text-muted">
              {rts.map((r) => r._type === "rt" && <RichText key={r._key} value={r.body} plain className="[&_a]:text-ink [&_a]:underline [&_p+p]:mt-3" />)}
            </ClampText>
          )}
          {btns.length > 0 && <div className="mt-10"><Buttons items={btns} context={hText(heads)} /></div>}
        </div>
      </div>
    </section>
  );
}

/** Extra blocks of a section (text, buttons, call link, lists) in their original order. */
function Extras({ atoms, settings, dark }: { atoms: Atom[]; settings: SiteSettings; dark?: boolean }) {
  if (!atoms.length) return null;
  return <div className="[&_.max-w-\[46rem\]]:max-w-2xl"><Stack atoms={atoms} settings={settings} dark={dark} /></div>;
}
const leadingHeads = (atoms: Atom[]) => { let k = 0; while (k < atoms.length && atoms[k]._type === "hdg") k++; return { heads: atoms.slice(0, k) as HeadingAtom[], after: atoms.slice(k) }; };
const Heads = ({ heads, className, light }: { heads: HeadingAtom[]; className: string; light?: boolean }) => <>{heads.map((h) => (h.level >= 5 ? <Heading key={h._key} a={h} dark={light} className="mb-5" /> : <SplitHeading key={h._key} a={h} className={`${className} [&+h2]:mt-3 [&+h3]:mt-3`} />))}</>;

/* ---------- 2. services as expanding panels (feature boxes, or a list of bold-titled items) ---------- */
type Draft = { key: string; title: string; text?: string; href?: string; body?: React.ReactNode; img: ImgT | null; words: string };
function draftOf(s: Section, settings: SiteSettings): { group: Omit<PanelGroup, "items">; items: Draft[] } {
  const { heads, after } = leadingHeads(s.atoms);
  const feat = after.find((a) => featureItems(a));
  const boxes = after.filter((a): a is BoxAtom => a._type === "box" && !isPhoneBox(a));
  // Sub-topics (an H3 with its text and its own "Read More") are cards too
  const subs = !feat && !boxes.length ? subGroups(s.atoms) : null;
  const plain = (atoms: Atom[]) => atoms.filter((a) => a._type === "rt").map((a) => (a._type === "rt" ? a.body.map((b) => ((b as { children?: { text?: string }[] }).children || []).map((c) => c.text || "").join("")).join(" ") : "")).join(" ");
  const items: Draft[] = feat
    ? (featureItems(feat) || []).map((it) => ({ key: it._key, title: it.title, img: null, words: it.text, body: <RichText value={it.body} plain className="[&_p>strong:first-child]:sr-only" /> }))
    : subs
      ? subs.groups.map((g) => ({ key: g.head._key, title: g.head.text, href: (g.body.find((a) => a._type === "btn") as ButtonAtom | undefined)?.href, img: null, words: plain(g.body), body: <>{g.body.map((a) => (a._type === "rt" ? <RichText key={a._key} value={a.body} plain /> : null))}</> }))
      : boxes.map((b) => ({ key: b._key, title: b.title || "", text: b.text, href: b.href, img: b.image || null, words: b.text || "", body: b.body?.length ? <RichText value={b.body} plain /> : undefined }));
  const k = feat ? after.indexOf(feat) : -1;
  const pre = subs
    ? subs.lead.filter((a) => a._type !== "hdg" && a._type !== "btn")
    : (k >= 0 ? after.slice(0, k) : after).filter((a) => a._type !== "box" || isPhoneBox(a)).filter((a) => a._type !== "img" && a._type !== "btn");
  const post = subs ? subs.tail.filter((a) => a._type !== "btn" && a._type !== "img") : k >= 0 ? after.slice(k + 1).filter((a) => a._type !== "btn") : [];
  const btns = (subs ? [...subs.lead, ...subs.tail] : after).filter((a): a is ButtonAtom => a._type === "btn");
  return {
    group: {
      key: s._key,
      heading: <Heads heads={heads} className="h-lg text-ink" />,
      intro: pre.length || post.length ? <ClampText lines={3}><Extras atoms={[...pre, ...post]} settings={settings} /></ClampText> : undefined,
      buttons: btns.length ? <Buttons items={btns} context={hText(heads)} /> : undefined,
    },
    items,
  };
}
/**
 * A panel's photo: its own; else one of these sections' own photos that shows what the panel's
 * name says; else one that shows what the panel's text names ("stone steps"); else a job photo
 * that shows what the name says. Never a random photo.
 */
function Services({ list, settings, pick, grid = false }: { list: Section[]; settings: SiteSettings; pick: Picker; grid?: boolean }) {
  const drafts = list.map((s) => draftOf(s, settings));
  const all = drafts.flatMap((d) => d.items);
  const free = list.flatMap((s) => s.atoms.flatMap((a) => (a._type === "img" ? [a.image] : [])));
  const homeOf = new Map(list.flatMap((s) => s.atoms.flatMap((a) => (a._type === "img" ? [[a.image.src, s._key] as const] : []))));
  const sectionOf = new Map(drafts.flatMap((d) => d.items.map((it) => [it.key, d.group.key] as const)));
  const take = (test: (im: ImgT) => boolean) => { const k = free.findIndex(test); return k >= 0 ? free.splice(k, 1)[0] : null; };
  // 1. a photo chosen by eye for this service; 2. one of the section's own photos showing what the
  // name says; 3. a job photo showing what the name says; 4. for a quality ("Built with Pride"),
  // one of its own section's photos that shows nothing its words contradict. Never a random photo.
  // (pick registers the chosen photo so nothing else on the page repeats it)
  for (const it of all) if (!it.img) { const o = overridePhoto(it.title); if (o) { it.img = pick(it.title) || o; const k = free.findIndex((im) => im.src === o.src); if (k >= 0) free.splice(k, 1); } }
  for (const it of all) { const tag = photoTagFor(it.title); if (!it.img && tag) it.img = take((im) => labelsOf(im.src).includes(tag)); }
  for (const it of all) if (!it.img) it.img = pick(it.title);
  const names = (t: string) => ALL_LABELS.filter((l) => textMentions(t, l));
  for (const it of all) {
    if (it.img || photoTagFor(it.title) || !isAbstract(it.title)) continue;
    it.img = take((im) => homeOf.get(im.src) === sectionOf.get(it.key) && names(it.words).every((l) => labelsOf(im.src).includes(l)));
  }
  const groups: PanelGroup[] = drafts.map((d) => ({ ...d.group, items: d.items.map((x) => ({ key: x.key, title: x.title, text: x.text, href: x.href, body: x.body, img: x.img })) }));
  // A grid group without photos of its own shows its words over one job photo for the group's subject
  if (grid) for (const [i, g] of groups.entries()) if (g.items.filter((it) => it.img).length * 2 < g.items.length) g.photo = pick(hText(list[i].atoms));
  return (
    <section id={list[0].anchor} className="bg-paper">
      {/* The home page piles its cards. A service page's first card group is the clean grid and any group after it is compact rows */}
      {grid ? <><ServiceGrid groups={groups.slice(0, 1)} />{groups.length > 1 && <ServiceRows groups={groups.slice(1)} />}</> : <ServiceStack groups={groups} />}
    </section>
  );
}

/* ---------- 3. process: the step in view lights up, a pinned card shows where you are ---------- */
function ProcessRail({ s, settings, pick }: { s: Section; settings: SiteSettings; pick: Picker }) {
  const { heads } = leadingHeads(s.atoms);
  const steps = s.atoms.filter((a): a is BoxAtom => a._type === "box" && !isPhoneBox(a));
  const rest = s.atoms.filter((a) => !heads.includes(a as HeadingAtom) && !steps.includes(a as BoxAtom) && a._type !== "img");
  const head = <><Heads heads={heads} className="h-xl text-ink" />{rest.length > 0 && <div className="mx-auto mt-6 max-w-2xl text-muted"><Extras atoms={rest} settings={settings} /></div>}</>;
  return (
    <section id={s.anchor} className="theme-light bg-mist">
      <ProcessSteps head={head} steps={steps.map((b) => ({ key: b._key, title: b.title || "", text: b.text, body: b.body?.length ? <RichText value={b.body} plain /> : undefined, img: pick(b.title || "") || overridePhoto(b.title || "") }))} />
    </section>
  );
}

/* ---------- 4. why choose us: a checklist that ticks itself on forest green ---------- */
function WhyDark({ s, settings }: { s: Section; pick?: Picker; settings: SiteSettings }) {
  const { heads } = leadingHeads(s.atoms);
  const items = s.atoms.filter((a): a is BoxAtom => a._type === "box" && !isPhoneBox(a));
  const other = s.atoms.filter((a) => !heads.includes(a as HeadingAtom) && !items.includes(a as BoxAtom) && a._type !== "img");
  const own = s.atoms.filter((a) => a._type === "img");
  const head = <><Heads heads={heads} className="h-lg text-white" light />{other.length > 0 && <div className="mt-6 [&_.max-w-\[46rem\]]:max-w-md"><Extras atoms={other} settings={settings} dark /></div>}</>;
  return (
    <section id={s.anchor} className="theme-dark relative overflow-clip bg-basalt text-white">
      <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_0%_0%,rgb(50_205_50/0.12),transparent_60%)]" aria-hidden="true" />
      <div className="relative">
        <WhyChecklist head={head} items={items.map((b) => ({ key: b._key, title: b.title || "", text: b.text, body: b.body?.length ? <RichText value={b.body} plain /> : undefined }))} />
        {own.length > 0 && <div className="container-x grid grid-cols-2 gap-3 pb-20 lg:grid-cols-3">{own.map((a) => a._type === "img" && <figure key={a._key} className="relative aspect-[4/3] overflow-hidden rounded-[18px]"><Img image={a.image} fill loading="lazy" sizes="400px" className="object-cover" /></figure>)}</div>}
      </div>
    </section>
  );
}

/* ---------- 5. project photos: a large viewer with numbered thumbnails ---------- */
function ProjectRows({ s, g, settings }: { s: Section; g: GalleryAtom; settings: SiteSettings }) {
  const { heads } = leadingHeads(s.atoms);
  const other = s.atoms.filter((a) => !heads.includes(a as HeadingAtom) && a !== g);
  const head = <><Heads heads={heads} className="h-xl text-ink" />{other.length > 0 && <div className="mt-6 max-w-2xl"><Extras atoms={other} settings={settings} /></div>}</>;
  return <div id={s.anchor}><HorizontalGallery images={g.images} head={head} /></div>;
}

/* ---------- 6. before & after: a row of drag sliders with captions ---------- */
function BeforeAfterBlock({ s, ba, settings }: { s: Section; ba: BeforeAfterAtom; settings: SiteSettings }) {
  const { heads } = leadingHeads(s.atoms);
  const other = s.atoms.filter((a) => !heads.includes(a as HeadingAtom) && a !== ba);
  return (
    <section id={s.anchor} className="overflow-hidden bg-surface">
      <div className="container-x py-24 sm:py-32">
        <div className="mb-12 grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7"><Heads heads={heads} className="h-xl text-ink" /></div>
          {other.length > 0 && <div className="lg:col-span-5"><Extras atoms={other} settings={settings} /></div>}
        </div>
        {ba.items.length === 1 ? (
          <div className="max-w-4xl"><BeforeAfter before={ba.items[0].before} after={ba.items[0].after} caption={ba.items[0].caption} sweep aspect="aspect-[4/3] sm:aspect-[16/10]" sizes="(min-width: 1024px) 900px, 100vw" /></div>
        ) : (
          <Carousel label="Before and after" slideClass="w-[88%] sm:w-[64%] lg:w-[48%]">
            {ba.items.map((it, k) => <BeforeAfter key={it._key} before={it.before} after={it.after} caption={it.caption} sweep={k === 0} sizes="(min-width: 1024px) 620px, 88vw" />)}
          </Carousel>
        )}
      </div>
    </section>
  );
}

/* ---------- 7. reviews: a moving strip of Google review cards ---------- */
function ReviewStrip({ s, rv, settings }: { s: Section; rv: ReviewsAtom; settings: SiteSettings }) {
  const { heads } = leadingHeads(s.atoms);
  const btns = s.atoms.filter((a): a is ButtonAtom => a._type === "btn");
  const other = s.atoms.filter((a) => !heads.includes(a as HeadingAtom) && a !== rv && a._type !== "btn");
  return (
    <section id={s.anchor} className="theme-light overflow-hidden bg-mist py-24 sm:py-36">
      <div className="container-x mb-14 grid gap-8 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7"><div className="flex items-center gap-4"><GoogleG className="h-9 w-9 shrink-0" /><div><Heads heads={heads} className="h-lg text-ink" /></div></div></div>
        <div className="lg:col-span-5">{other.length > 0 && <div className="mb-6"><Extras atoms={other} settings={settings} /></div>}{btns.length > 0 && <Buttons items={btns} context={hText(heads)} />}</div>
      </div>
      <div className="marquee">
        <div className="marquee-track" style={{ "--dur": `${Math.max(30, rv.items.length * 9)}s` } as React.CSSProperties}>
          {[0, 1].map((c) => (
            <div key={c} className="flex shrink-0 items-stretch" aria-hidden={c === 1 || undefined}>
              {[...rv.items, ...(rv.items.length < 5 ? rv.items : [])].map((r, i) => (
                <figure key={`${r._key}-${i}`} className="mr-5 flex w-[320px] shrink-0 flex-col rounded-[20px] bg-surface p-7 shadow-[var(--shadow-card)] ring-1 ring-line/70 sm:w-[380px]">
                  <div className="flex items-center justify-between gap-4">
                    <figcaption className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-paper font-display text-[1.2rem] text-ink ring-1 ring-line" aria-hidden="true">{(r.name || "G").trim().charAt(0).toUpperCase()}</span>
                      <span>{r.name && <span className="block text-[14.5px] font-semibold leading-tight text-ink">{r.name}</span>}{r.meta && <span className="block text-[12.5px] text-subtle">{r.meta}</span>}</span>
                    </figcaption>
                    <span title="Review on Google"><GoogleG className="h-6 w-6" /><span className="sr-only">Google review</span></span>
                  </div>
                  <blockquote className="mt-5 line-clamp-6 whitespace-pre-line text-[15px] leading-[1.8] text-muted">{r.text}</blockquote>
                </figure>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** A list as hairline rows (ORA location list); long lists of short items fall into columns. */
function ChipList({ a }: { a: ListAtom }) {
  const many = a.items.length > 6;
  return (
    <ul className={`border-t border-ink/10 ${many ? "grid sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-3" : ""}`}>
      {a.items.map((it) => (
        <li key={it._key} className="flex items-baseline gap-4 border-b border-ink/10 py-4 text-[15.5px] leading-[1.55] text-ink">
          <span className="h-1.5 w-1.5 shrink-0 -translate-y-0.5 rounded-full bg-lime-ink" aria-hidden="true" />
          <div className="[&_a]:underline [&_a]:decoration-ink/25 [&_a]:underline-offset-4 hover:[&_a]:decoration-ink [&_p]:inline [&_strong]:font-semibold">{it.href && !hasLink(it.body) ? <SmartLink href={it.href}><RichText plain value={it.body} /></SmartLink> : <RichText plain value={it.body} />}</div>
        </li>
      ))}
    </ul>
  );
}

/* ---------- 8. a full-width parallax photo band with a glass panel ---------- */
function PhotoBand({ s, pick, alt = false }: { s: Section; pick: Picker; topic?: string; alt?: boolean }) {
  const own = s.atoms.find((a) => a._type === "img");
  const img = own && own._type === "img" ? own.image : pick(mainHeading(s.atoms));
  const { heads, after } = leadingHeads(s.atoms.filter((a) => a !== own));
  const body = after.filter((a) => a._type === "rt" || a._type === "hdg");
  const lists = after.filter((a): a is ListAtom => a._type === "list");
  const btns = after.filter((a): a is ButtonAtom => a._type === "btn");
  const phone = after.find((a) => isPhoneBox(a)) as BoxAtom | undefined;
  if (!img) {
    // No photo that shows this subject: the words on their own, as a clean editorial band
    return (
      <section id={s.anchor} className={alt ? "bg-paper" : "bg-mist"}>
        <div className="container-x grid gap-10 py-24 sm:py-32 lg:grid-cols-12 lg:gap-16">
          <div className={`lg:col-span-5 ${alt ? "lg:order-2 lg:col-start-8" : ""}`}><div className="lg:sticky lg:top-28"><Heads heads={heads} className="h-xl text-ink" /></div></div>
          <div className={`lg:col-span-7 ${alt ? "lg:order-1 lg:col-start-1 lg:row-start-1" : ""}`} data-reveal="">
            {body.length > 0 && (
              <ClampText lines={6} className="text-[16px] leading-[1.85] text-muted">
                {body.map((a) => (a._type === "rt" ? <RichText key={a._key} value={a.body} plain className="[&_a]:text-ink [&_a]:underline [&_p+p]:mt-3 [&_strong]:text-ink" /> : a._type === "hdg" ? <Heading key={a._key} a={a} className="mt-5 mb-2 !font-sans !text-[16px] !font-semibold text-ink" /> : null))}
              </ClampText>
            )}
            {lists.length > 0 && <div className="mt-8"><ChipList a={{ ...lists[0], items: lists.flatMap((l) => l.items) }} /></div>}
            {(btns.length > 0 || phone) && <div className="mt-9 flex flex-wrap items-center gap-6">{btns.length > 0 && <Buttons items={btns} context={hText(heads)} />}{phone && <PhoneLink a={phone} />}</div>}
          </div>
        </div>
      </section>
    );
  }
  return (
    <section id={s.anchor} className="relative isolate flex min-h-[640px] items-center overflow-hidden bg-basalt py-24 text-white sm:min-h-[88vh]">
      <ScrollVar name="--sp" />
      <div className="band-img absolute inset-x-0 -top-[14%] -z-20 h-[128%]"><Img image={img} fill loading="lazy" sizes="100vw" className="object-cover" /></div>
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-basalt/85 via-basalt/45 to-transparent" aria-hidden="true" />
      <div className="container-x">
        <div data-reveal="" className={`${lists.length ? "max-w-2xl" : "max-w-xl"} rounded-[28px] bg-basalt/50 p-7 ring-1 ring-white/15 backdrop-blur-md sm:p-10`}>
          
          <Heads heads={heads} className="h-lg text-white" light />
          {body.length > 0 && (
            <ClampText lines={7} dark className="mt-6 text-[15.5px] leading-[1.85] text-white/80">
              {body.map((a) => (a._type === "rt" ? <RichText key={a._key} value={a.body} plain className="[&_a]:text-white [&_a]:underline [&_p+p]:mt-3 [&_strong]:text-white" /> : a._type === "hdg" ? <Heading key={a._key} a={a} dark className="mt-5 mb-2 !font-sans !text-[15.5px] !font-semibold text-white" /> : null))}
            </ClampText>
          )}
          {lists.map((l) => <div key={l._key} className="mt-7"><PanelList a={l} /></div>)}
          {(btns.length > 0 || phone) && <div className="mt-8 flex flex-wrap items-center gap-6">{btns.length > 0 && <Buttons items={btns} dark context={hText(heads)} />}{phone && <PhoneLink a={phone} dark />}</div>}
        </div>
      </div>
    </section>
  );
}

/* ---------- 9. a run of short text sections: a grid of photo tiles that rise in ---------- */
const wordCount = (atoms: Atom[]) => (JSON.stringify(atoms).match(/"text":"([^"]*)"/g) || []).join(" ").split(/\s+/).length;
const isShort = (s: Section) => !s.atoms.some((a) => a._type === "list") && wordCount(s.atoms.filter((a) => a._type !== "btn")) <= 34;
function ShortTiles({ run, pick, settings }: { run: Section[]; pick: Picker; topic?: string; settings: SiteSettings }) {
  const cols = run.length % 3 === 0 || run.length >= 5 ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2";
  return (
    <div className="bg-paper">
      <div className={`container-x grid gap-4 py-16 sm:py-24 ${cols}`}>
        {run.map((s, i) => {
          const own = s.atoms.find((a) => a._type === "img");
          const img = own && own._type === "img" ? own.image : pick(mainHeading(s.atoms));
          const atoms = s.atoms.filter((a) => a !== own);
          const { heads, after } = leadingHeads(atoms);
          if (!img) {
            const tones = ["bg-basalt text-white", "bg-moss text-white", "bg-surface text-ink ring-1 ring-line/80"];
            const light = i % 3 === 2;
            return (
              <section key={s._key} id={s.anchor} data-reveal="" style={{ "--d": i % 3 } as React.CSSProperties} className={`relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-[24px] p-7 sm:min-h-[340px] sm:p-8 ${tones[i % 3]}`}>
                <div className="mt-auto">
                  <Heads heads={heads} className={`font-display text-[clamp(1.5rem,1.3rem+0.8vw,2rem)] leading-[1.15] ${light ? "text-ink" : "text-white"}`} light={!light} />
                  {after.length > 0 && <div className={`mt-3 text-[15px] leading-[1.7] ${light ? "text-muted" : "text-white/80"}`}><Extras atoms={after} settings={settings} dark={!light} /></div>}
                </div>
              </section>
            );
          }
          return (
            <section key={s._key} id={s.anchor} data-reveal="" style={{ "--d": i % 3 } as React.CSSProperties} className="group relative isolate flex min-h-[360px] flex-col justify-end overflow-hidden rounded-[24px] bg-basalt p-7 text-white sm:min-h-[400px] sm:p-8">
              <Img image={img} fill loading="lazy" sizes="(min-width: 1024px) 420px, (min-width: 640px) 50vw, 100vw" className="-z-20 object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.06]" />
              <div className="absolute inset-0 -z-10 bg-gradient-to-t from-basalt/95 via-basalt/55 to-basalt/5" aria-hidden="true" />
              <Heads heads={heads} className="font-display text-[clamp(1.5rem,1.3rem+0.8vw,2rem)] leading-[1.15] text-white" light />
              {after.length > 0 && <div className="mt-3 text-[15px] leading-[1.7] text-white/80 [&_.btn-primary]:mt-2"><Extras atoms={after} settings={settings} dark /></div>}
            </section>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Picks a design for each section, the same on every page as on the home page. Text sections:
 * a lone one is a photo band; short ones sit together as tiles. Service boxes, bold-titled
 * lists and sub-topics are always the flash cards; “Why” boxes alternate between the dark reasons band and
 * photo tiles. Anything else uses the standard layouts.
 */
/** A section that is one sub-topic on its own: an H3 (or H4) with its text, maybe a photo or a "Read More". */
const isLoneSub = (s: Section) => {
  const heads = s.atoms.filter((a): a is HeadingAtom => a._type === "hdg");
  return heads.length === 1 && heads[0].level >= 3 && heads[0].level <= 4 && s.atoms[0] === heads[0] && s.atoms.some((a) => a._type === "rt") && s.atoms.every((a) => ["hdg", "rt", "img", "btn"].includes(a._type));
};
/** A short lead-in (an H2 with its text) that the sub-topics after it belong to. */
const isLeadIn = (s: Section) => s.atoms.some((a) => a._type === "hdg" && a.level <= 2) && !s.atoms.some((a) => a._type === "hdg" && a.level >= 3) && s.atoms.every((a) => ["hdg", "rt", "btn"].includes(a._type)) && ["story", "flow"].includes(layoutOf(s, false));
/**
 * Runs of two or more one-sub-topic sections (the live page's "Brick & Stone Paver Repairs",
 * "Chimney & Fireplace Repairs"... each stored as its own section) join their lead-in into one
 * section, so they show as flash cards. Nothing is dropped or reordered.
 */
function joinSubRuns(sections: Section[]): Section[] {
  const out: Section[] = [];
  let i = 0;
  while (i < sections.length) {
    let j = i;
    while (j < sections.length && isLoneSub(sections[j])) j++;
    if (j - i >= 2) {
      const lead = out.length && isLeadIn(out[out.length - 1]) ? out.pop()! : undefined;
      const first = lead || sections[i];
      out.push({ ...first, _key: `${first._key}-subs`, atoms: [...(lead ? lead.atoms : []), ...sections.slice(i, j).flatMap((s) => s.atoms)] });
      i = j;
    } else { out.push(sections[i]); i++; }
  }
  return out;
}

export function MotionSections({ sections: input, settings, pick, topic = "", closingImg, introLight = false, home = false }: { sections: Section[]; settings: SiteSettings; pick: Picker; topic?: string; closingImg?: ImgT | null; introLight?: boolean; home?: boolean }) {
  const sections = joinSubRuns(splitSections(input));
  const layouts = sections.map((s, i) => layoutOf(s, i === sections.length - 1));
  // Every service page gets the home page's flash cards: where a page has no service list, its first "why" boxes are the cards
  const hasCards = layouts.some((l) => l === "flash" || l === "features" || l === "subs");
  const out: React.ReactNode[] = [];
  const std = (list: Section[], key: string) => <Sections key={key} sections={list} settings={settings} pick={pick} topic={topic} endsPage={list.includes(sections[sections.length - 1])} closingImg={closingImg} />;
  let whyTurn = 0;
  let bandTurn = 0;
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    const layout = layouts[i];
    const find = <T extends Atom["_type"]>(t: T) => s.atoms.find((a) => a._type === t) as Extract<Atom, { _type: T }> | undefined;
    const only = (allowed: string[]) => s.atoms.every((a) => allowed.includes(a._type));
    if (layout === "split" && find("video") && only(["hdg", "rt", "btn", "video"])) out.push(<IntroReel key={s._key} s={s} light={introLight} />);
    else if (layout === "flash" || layout === "features" || layout === "subs") {
      const list = [s];
      while (i + 1 < sections.length && layouts[i + 1] === layout) list.push(sections[++i]);
      out.push(<Services key={s._key} list={list} settings={settings} pick={pick} grid={!home} />);
    } else if (layout === "stack") out.push(<ProcessRail key={s._key} s={s} settings={settings} pick={pick} />);
    else if (layout === "tiles") {
      const turn = whyTurn++;
      if (!hasCards && turn === 0) out.push(<Services key={s._key} list={[s]} settings={settings} pick={pick} grid={!home} />);
      else out.push((hasCards ? turn : turn - 1) % 2 === 0 ? <WhyDark key={s._key} s={s} pick={pick} settings={settings} /> : std([s], s._key));
    }
    else if (layout === "carousel" && find("gallery") && (find("gallery")?.images.length || 0) >= 3) out.push(<ProjectRows key={s._key} s={s} g={find("gallery")!} settings={settings} />);
    else if (layout === "ba" && find("ba")) out.push(<BeforeAfterBlock key={s._key} s={s} ba={find("ba")!} settings={settings} />);
    else if (layout === "carousel" && find("reviews")) out.push(<ReviewStrip key={s._key} s={s} rv={find("reviews")!} settings={settings} />);
    else if (layout === "story") {
      const run = [s];
      while (i + 1 < sections.length && layouts[i + 1] === "story") run.push(sections[++i]);
      // Short ones (a heading and a line or two) sit together as tiles; the rest are bands, alternating
      let k = 0;
      while (k < run.length) {
        let e = k; while (e < run.length && isShort(run[e])) e++;
        if (e - k >= 2) { out.push(<ShortTiles key={`tiles-${run[k]._key}`} run={run.slice(k, e)} pick={pick} topic={topic} settings={settings} />); k = e; continue; }
        out.push(<PhotoBand key={run[k]._key} s={run[k]} pick={pick} topic={topic} alt={bandTurn++ % 2 === 1} />); k++;
      }
    } else out.push(std([s], s._key));
  }
  return <>{out}</>;
}

/** The home page: the same designs with the home topic for picked photos. */
export function HomeSections({ sections, settings, pick, introLight = false }: { sections: Section[]; settings: SiteSettings; pick: Picker; introLight?: boolean }) {
  return <MotionSections sections={sections} settings={settings} pick={pick} topic="hardscaping patio" introLight={introLight} home />;
}
