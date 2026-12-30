import type { Atom, BoxAtom, ButtonAtom, HeadingAtom, Img as ImgT, Section, SiteSettings } from "@/lib/types";
import { RichText } from "@/components/blocks/RichText";
import { Img } from "@/components/ui/Img";
import { BeforeAfterRow, Boxes, Buttons, CheckList, FaqList, FeatureCards, FlashCards, FormCard, Gallery, Heading, HtmlEmbed, MapEmbed, PhoneLink, PhotoTiles, Reviews, Video, featureItems, isPhoneBox } from "./atoms";
import { createPicker, type Picker } from "@/lib/photos";
import { Words } from "@/components/ui/Words";
import { BoxStack, StoryCard, SubCards, subGroups } from "./stories";

/**
 * Renders a page's sections (the live page's content, in order) as a calm, editorial story:
 * one idea per section, generous space, alternating stone backgrounds and hairlines.
 * Words, heading levels, lists, FAQs, buttons and links are exactly as stored; only the
 * layout is chosen here, from the kind of blocks a section holds.
 */

type Run =
  | { kind: "text"; atoms: Atom[] }
  | { kind: "buttons"; atoms: ButtonAtom[] }
  | { kind: "boxes"; atoms: BoxAtom[] }
  | { kind: "images"; images: ImgT[] }
  | { kind: "single"; atom: Atom };

const TEXT = new Set(["hdg", "rt", "list"]);
const MEDIA = new Set(["img", "video", "map"]);

export function toRuns(atoms: Atom[]): Run[] {
  const runs: Run[] = [];
  for (const a of atoms) {
    const last = runs[runs.length - 1];
    const kind = TEXT.has(a._type) || isPhoneBox(a) ? "text" : a._type === "btn" ? "buttons" : a._type === "box" ? "boxes" : a._type === "img" ? "images" : "single";
    if (kind === "images") {
      const img = (a as Extract<Atom, { _type: "img" }>).image;
      if (last?.kind === "images") last.images.push(img);
      else runs.push({ kind: "images", images: [img] });
    } else if (kind === "single") runs.push({ kind: "single", atom: a });
    else if (last && last.kind === kind) (last.atoms as Atom[]).push(a);
    else runs.push({ kind, atoms: [a] } as Run);
  }
  return runs;
}

/** Text of the last heading before this run (gives generic buttons a clear accessible name). */
function headingBefore(runs: Run[], i: number) {
  for (let j = i; j >= 0; j--) {
    const r = runs[j];
    if (r.kind === "text") { const h = [...r.atoms].reverse().find((a) => a._type === "hdg"); if (h && h._type === "hdg") return h.text; }
  }
  return undefined;
}

/**
 * One idea per section: a section that starts a second topic (a new H2 after text, as on the
 * home page's "Landscaping Services") is shown as its own section. Nothing is removed or reordered.
 */
export function splitSections(sections: Section[]): Section[] {
  const out: Section[] = [];
  for (const s of sections) {
    let cur: Atom[] = [];
    let part = 0;
    const atoms = s.atoms;
    for (let i = 0; i < atoms.length; i++) {
      const a = atoms[i];
      // Start of a heading run that contains an H1/H2, after some non-heading content
      // (only after text or boxes: a heading that follows a video or photo still belongs with it)
      if (a._type === "hdg" && cur.some((x) => ["rt", "list", "box", "btn", "faq", "gallery", "reviews"].includes(x._type)) && cur.some((x) => x._type === "hdg") && atoms[i - 1]?._type !== "hdg") {
        let j = i; let hasH2 = false;
        while (j < atoms.length && atoms[j]._type === "hdg") { if ((atoms[j] as HeadingAtom).level <= 2) hasH2 = true; j++; }
        if (hasH2) { out.push({ ...s, _key: `${s._key}-${part++}`, atoms: cur }); cur = []; }
      }
      cur.push(a);
    }
    if (cur.length) out.push({ ...s, _key: part ? `${s._key}-${part}` : s._key, anchor: part ? undefined : s.anchor, atoms: cur });
  }
  return out;
}

function TextRun({ atoms, dark, lead = false }: { atoms: Atom[]; dark?: boolean; lead?: boolean }) {
  return (
    <div className="max-w-[46rem]">
      {atoms.map((a, i) => {
        const prev = atoms[i - 1];
        if (a._type === "hdg") {
          const afterText = prev && prev._type !== "hdg";
          return <Heading key={a._key} a={a} dark={dark} className={`${afterText ? "mt-12" : i > 0 && prev?._type === "hdg" && prev.level < 5 ? "mt-3" : ""} ${a.level >= 5 ? "mb-6" : "mb-6"} ${dark && a.level < 5 ? "text-white" : a.level < 5 ? "text-ink" : ""}`} />;
        }
        if (a._type === "rt") return <RichText key={a._key} value={a.body} className={`${i > 0 && prev?._type !== "hdg" ? "mt-5" : ""} ${lead ? "!text-[1.0625rem] sm:!text-[1.125rem]" : ""} ${dark ? "!text-white/75 [&_a]:!text-white [&_h2]:!text-white [&_h3]:!text-white [&_strong]:!text-white" : ""} [&>p:first-child]:mt-0`} />;
        if (a._type === "list") return <div key={a._key} className="mt-7"><CheckList a={a} dark={dark} /></div>;
        if (isPhoneBox(a)) return <div key={a._key} className="mt-6"><PhoneLink a={a as BoxAtom} dark={dark} /></div>;
        return null;
      })}
    </div>
  );
}

function Images({ images, compact = false }: { images: ImgT[]; compact?: boolean }) {
  if (images.length === 1 && !compact)
    return (
      <figure className="media relative aspect-[16/10]">
        <Img image={images[0]} fill loading="lazy" sizes="(min-width: 1280px) 1200px, 100vw" className="object-cover" />
      </figure>
    );
  return (
    <div className="grid grid-cols-2 gap-3 lg:gap-4">
      {images.map((im, i) => (
        <figure key={i} className="media relative aspect-[4/5]">
          <Img image={im} fill loading="lazy" sizes="(min-width: 1024px) 300px, 50vw" className="object-cover" />
        </figure>
      ))}
    </div>
  );
}

function RunView({ run, settings, dark, context, compact }: { run: Run; settings: SiteSettings; dark?: boolean; context?: string; compact?: boolean }) {
  switch (run.kind) {
    case "text": return <TextRun atoms={run.atoms} dark={dark} />;
    case "buttons": return <Buttons items={run.atoms} dark={dark} context={context} />;
    case "boxes": return <Boxes items={run.atoms} dark={dark} compact={compact} />;
    case "images": return <Images images={run.images} compact={compact} />;
    case "single": {
      const a = run.atom;
      switch (a._type) {
        case "faq": return <FaqList a={a} />;
        case "reviews": return <Reviews a={a} dark={dark} />;
        case "gallery": return <Gallery a={a} />;
        case "ba": return <BeforeAfterRow a={a} />;
        case "video": return <div className="max-w-xl"><Video url={a.url} /></div>;
        case "map": return <MapEmbed title={a.title} url={a.url} />;
        case "form": return <div className="max-w-xl"><FormCard formKey={a.formKey} settings={settings} /></div>;
        case "html": return <div className="max-w-2xl"><HtmlEmbed html={a.html} /></div>;
        default: return null;
      }
    }
  }
}

/** Runs one after the other, with a quiet rhythm between them. */
export function Stack({ atoms, settings, dark, compact }: { atoms: Atom[]; settings: SiteSettings; dark?: boolean; compact?: boolean }) {
  const runs = toRuns(atoms);
  return (
    <>
      {runs.map((r, j) => {
        const prev = runs[j - 1];
        const gap = !prev ? "" : prev.kind === "text" && r.kind === "buttons" ? "mt-9" : r.kind === "text" && r.atoms[0]?._type === "hdg" ? "mt-16" : "mt-10";
        return <div key={j} className={gap}><RunView run={r} settings={settings} dark={dark} context={headingBefore(runs, j)} compact={compact} /></div>;
      })}
    </>
  );
}

export type Layout = "cta" | "faq" | "ba" | "tiles" | "flash" | "stack" | "features" | "carousel" | "subs" | "story" | "split" | "flow";

const WHY = /why|advantage|choose|benefit|invest/i;
const STEPS = /process|step|how we work|how it works/i;
/** The section's own title (not eyebrows): the only text a picked photo must match. */
const mainHeading = (s: Section) => (s.atoms.find((a) => a._type === "hdg" && a.level <= 4) as HeadingAtom | undefined)?.text || "";
const headingText = (s: Section) => s.atoms.filter((a): a is HeadingAtom => a._type === "hdg").map((a) => a.text).join(" ");

export function layoutOf(s: Section, isLast: boolean): Layout {
  const types = s.atoms.map((a) => a._type);
  const has = (t: string) => types.includes(t as Atom["_type"]);
  const only = (allowed: string[]) => s.atoms.every((a) => allowed.includes(a._type) || isPhoneBox(a));
  if (has("faq") && only(["hdg", "rt", "btn", "faq", "img"]) && types.filter((t) => t === "img").length <= 1) return "faq";
  if (isLast && has("btn") && types.length <= 5 && only(["hdg", "rt", "btn"])) return "cta";
  if (has("ba") && only(["hdg", "rt", "btn", "ba"])) return "ba";
  const boxes = s.atoms.filter((a) => a._type === "box" && !isPhoneBox(a)).length;
  if (boxes >= 2 && !["gallery", "reviews", "faq", "form", "html", "video", "map", "ba"].some(has)) {
    if (boxes >= 3 && WHY.test(headingText(s)) && !has("img")) return "tiles";
    if (boxes >= 3 && boxes <= 6 && STEPS.test(headingText(s))) return "stack";
    return "flash";
  }
  const big = s.atoms.filter((a) => a._type === "reviews" || (a._type === "gallery" && !a.large)).length;
  if (big === 1 && only(["hdg", "rt", "btn", "list", "gallery", "reviews"])) return "carousel";
  if (s.atoms.some((a) => featureItems(a)) && only(["hdg", "rt", "btn", "list"])) return "features";
  if (only(["hdg", "rt", "btn", "img"]) && subGroups(s.atoms)) return "subs";
  const media = s.atoms.filter((a) => MEDIA.has(a._type)).length;
  const text = s.atoms.filter((a) => TEXT.has(a._type)).length;
  const titled = s.atoms.some((a) => a._type === "hdg" && a.level <= 4);
  // One job photo with words: the photo becomes the card's background
  const imgs = s.atoms.filter((a) => a._type === "img").length;
  if (imgs === 1 && media === 1 && titled && only(["hdg", "rt", "btn", "list", "img"])) return "story";
  if (media >= 1 && media <= 2 && text >= 1 && !["box", "gallery", "reviews", "faq", "form", "html", "ba"].some(has)) return "split";
  // Words only (headings, text, lists, buttons): a story card over a fitting job photo
  if (titled && text >= 2 && only(["hdg", "rt", "btn", "list"]) && s.atoms.some((a) => a._type === "rt" || a._type === "list")) return "story";
  return "flow";
}

/** A short rule above a section's heading (ORA-style), in place of numbers. */
function Rule({ dark, center }: { dark?: boolean; center?: boolean }) {
  return <span className={`mb-7 block h-px w-12 ${dark ? "bg-lime-light/70" : "bg-lime-ink/60"} ${center ? "mx-auto" : ""}`} aria-hidden="true" />;
}

const startsWithEyebrow = (s: Section) => s.atoms[0]?._type === "hdg" && (s.atoms[0] as HeadingAtom).level >= 5;

/** Every photo a set of sections already shows (so picked photos never repeat one). */
export function photosIn(sections: Section[]): string[] {
  return sections.flatMap((s) => s.atoms.flatMap((a) => (a._type === "img" ? [a.image.src] : a._type === "gallery" ? a.images.map((i) => i.src) : a._type === "box" && a.image ? [a.image.src] : a._type === "ba" ? a.items.flatMap((i) => [i.before.src, i.after.src]) : [])));
}

/** Section title row: headings on the left, the opening text and buttons on the right. */
function HeadRow({ atoms, settings, dark }: { atoms: Atom[]; settings: SiteSettings; dark?: boolean }) {
  const heads = atoms.filter((a): a is HeadingAtom => a._type === "hdg");
  const other = atoms.filter((a) => a._type !== "hdg");
  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-14">
      <div className="lg:col-span-7">
        {heads.length > 0 && !(heads[0].level >= 5) && <Rule dark={dark} />}
        <TextRun atoms={heads} dark={dark} />
      </div>
      {other.length > 0 && <div className={`lg:col-span-5 [&_.max-w-\[46rem\]]:max-w-none ${other.every((a) => a._type === "btn") ? "lg:flex lg:justify-end" : ""}`}><Stack atoms={other} settings={settings} dark={dark} compact /></div>}
    </div>
  );
}

type Item = { kind: "one"; s: Section; layout: Layout } | { kind: "stories"; list: Section[] };

export function Sections({ sections: input, settings, pick: givenPick, endsPage = true, closingImg }: { sections: Section[]; settings: SiteSettings; numbered?: boolean; toneStart?: number; pick?: Picker; topic?: string; endsPage?: boolean; closingImg?: ImgT | null }) {
  const sections = splitSections(input);
  const pick = givenPick || createPicker(photosIn(sections));
  // Never two dark tile sections in a row
  const layouts = sections.reduce<Layout[]>((acc, s, i) => {
    const l = layoutOf(s, endsPage && i === sections.length - 1);
    return [...acc, l === "tiles" && acc[i - 1] === "tiles" ? "flash" : l];
  }, []);
  // Consecutive story cards sit together in one run
  const items = sections.reduce<Item[]>((acc, s, i) => {
    const last = acc[acc.length - 1];
    if (layouts[i] === "story") {
      if (last?.kind === "stories") last.list.push(s);
      else acc.push({ kind: "stories", list: [s] });
    } else acc.push({ kind: "one", s, layout: layouts[i] });
    return acc;
  }, []);
  return (
    <>
      {items.map((item) => {
        if (item.kind === "stories") {
          return (
            <div key={item.list[0]._key} className="bg-paper">
              <div className="container-x py-12 sm:py-16">
                {item.list.map((s, i) => {
                  const own = s.atoms.find((a) => a._type === "img");
                  const img = own && own._type === "img" ? own.image : pick(mainHeading(s));
                  const atoms = s.atoms.filter((a) => a !== own);
                  return <StoryCard key={s._key} id={s.anchor} atoms={atoms} img={img} i={i} context={headingText(s)} />;
                })}
              </div>
            </div>
          );
        }
        const { s, layout } = item;
        const shell = (cls: string, body: React.ReactNode) => (
          <section key={s._key} id={s.anchor} className={`scroll-mt-24 ${cls}`}>{body}</section>
        );
        const heads = s.atoms.filter((a): a is HeadingAtom => a._type === "hdg");

        if (layout === "cta") {
          const rts = s.atoms.filter((a) => a._type === "rt");
          const btns = s.atoms.filter((a): a is ButtonAtom => a._type === "btn");
          const img = closingImg || pick(mainHeading(s));
          return (
            <section key={s._key} id={s.anchor} className="theme-dark relative isolate scroll-mt-24 overflow-hidden bg-basalt text-white">
              {img && <Img image={img} fill loading="lazy" quality={65} sizes="100vw" className="-z-20 object-cover" />}
              <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(16_20_24/0.55),rgb(16_20_24/0.8))]" aria-hidden="true" />
              <div className="container-x flex min-h-[520px] flex-col items-center justify-center py-24 text-center sm:min-h-[620px]">
                {heads.map((h) => (h.level < 5 ? <SplitWordsHeading key={h._key} a={h} /> : <Heading key={h._key} a={h} dark className="mb-5" />))}
                {rts.map((r) => r._type === "rt" && <RichText key={r._key} value={r.body} plain className="mt-6 max-w-2xl text-[17px] leading-[1.75] text-white/80 [&_a]:text-white [&_a]:underline [&_p+p]:mt-3" />)}
                {btns.length > 0 && <div className="mt-10 flex justify-center"><Buttons items={btns} dark context={headingText(s)} className="justify-center" /></div>}
              </div>
            </section>
          );
        }

        if (layout === "faq") {
          const photo = s.atoms.find((a) => a._type === "img");
          const side = s.atoms.filter((a) => a._type !== "faq" && a !== photo);
          return shell("theme-light bg-paper", (
            <div className="container-x py-24 sm:py-32">
              <div className="mx-auto max-w-3xl text-center [&_.max-w-\[46rem\]]:mx-auto [&_p]:mx-auto">
                <Stack atoms={side} settings={settings} />
              </div>
              {photo && photo._type === "img" && <figure className="relative mx-auto mt-12 aspect-[21/9] max-w-3xl overflow-hidden rounded-[22px]"><Img image={photo.image} fill loading="lazy" sizes="(min-width: 768px) 768px, 100vw" className="object-cover" /></figure>}
              <div className="mx-auto mt-12 max-w-3xl">{s.atoms.filter((a) => a._type === "faq").map((a) => a._type === "faq" && <FaqList key={a._key} a={a} />)}</div>
            </div>
          ));
        }

        if (layout === "ba" || layout === "carousel") {
          const big = s.atoms.find((a) => a._type === "reviews" || a._type === "gallery" || a._type === "ba")!;
          return shell("bg-paper", (
            <div className="container-x py-24 sm:py-32">
              <HeadRow atoms={s.atoms.filter((a) => a !== big)} settings={settings} />
              <div className="reveal mt-14"><RunView run={{ kind: "single", atom: big }} settings={settings} /></div>
            </div>
          ));
        }

        if (layout === "tiles") {
          const tiles = s.atoms.filter((a): a is BoxAtom => a._type === "box" && !isPhoneBox(a));
          const rest = s.atoms.filter((a) => !tiles.includes(a as BoxAtom));
          return (
            <section key={s._key} id={s.anchor} className="theme-dark scroll-mt-24 bg-basalt text-white">
              <div className="container-x py-24 sm:py-32">
                <div className="mx-auto mb-14 max-w-3xl text-center">
                  {!startsWithEyebrow(s) && <Rule dark center />}
                  <Stack atoms={rest} settings={settings} dark />
                </div>
                <PhotoTiles items={tiles} pick={pick} />
              </div>
            </section>
          );
        }

        if (layout === "stack") {
          const cards = s.atoms.filter((a): a is BoxAtom => a._type === "box" && !isPhoneBox(a));
          const rest = s.atoms.filter((a) => !cards.includes(a as BoxAtom));
          return shell("bg-paper", (
            <div className="container-x py-24 sm:py-32">
              <HeadRow atoms={rest} settings={settings} />
              <div className="mt-14"><BoxStack items={cards} photos={cards.map((b) => b.image || pick(b.title || ""))} /></div>
            </div>
          ));
        }

        if (layout === "flash") {
          const own = s.atoms.filter((a) => a._type === "img").map((a) => (a._type === "img" ? a.image : null)).filter((x): x is ImgT => !!x);
          let o = 0;
          const cards = s.atoms.filter((a): a is BoxAtom => a._type === "box" && !isPhoneBox(a)).map((b) => (b.image || o >= own.length ? b : { ...b, image: own[o++] }));
          const used = new Set(cards.map((b) => b.image?.src));
          const side = s.atoms.filter((a) => a._type !== "box" || isPhoneBox(a)).filter((a) => !(a._type === "img" && used.has(a.image.src)));
          return shell("bg-paper", (
            <div className="container-x grid gap-12 py-24 sm:py-32 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-4">
                <div className="lg:sticky lg:top-32">{!startsWithEyebrow(s) && <Rule />}<Stack atoms={side} settings={settings} compact /></div>
              </div>
              <div className="min-w-0 lg:col-span-8"><FlashCards items={cards} pick={pick} /></div>
            </div>
          ));
        }

        if (layout === "features") {
          const list = s.atoms.find((a) => featureItems(a))!;
          const k = s.atoms.indexOf(list);
          const after = s.atoms.slice(k + 1);
          return shell("bg-paper", (
            <div className="container-x py-24 sm:py-32">
              <HeadRow atoms={s.atoms.slice(0, k)} settings={settings} />
              <div className="reveal mt-14">{list._type === "list" && <FeatureCards a={list} pick={pick} />}</div>
              {after.length > 0 && <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5"><Stack atoms={after} settings={settings} /></div>}
            </div>
          ));
        }

        if (layout === "subs") {
          const g = subGroups(s.atoms)!;
          return shell("bg-paper", (
            <div className="container-x py-24 sm:py-32">
              {g.lead.some((a) => a._type !== "hdg") ? <HeadRow atoms={g.lead} settings={settings} /> : <div className="max-w-3xl"><TextRun atoms={g.lead} /></div>}
              <div className="reveal mt-12"><SubCards groups={g.groups} photos={g.groups.map((x) => pick(x.head.text))} /></div>
              {g.tail.length > 0 && <div className="mt-12 max-w-3xl"><Stack atoms={g.tail} settings={settings} /></div>}
            </div>
          ));
        }

        if (layout === "split") {
          const media = s.atoms.filter((a) => MEDIA.has(a._type));
          const rest = s.atoms.filter((a) => !MEDIA.has(a._type));
          const film = media.some((m) => m._type === "video");
          return shell("bg-paper", (
            <div className="container-x grid items-center gap-12 py-24 sm:py-32 lg:grid-cols-12 lg:gap-20">
              <div className={film ? "order-2 lg:col-span-5" : "lg:col-span-6"}>
                {!startsWithEyebrow(s) && heads.length > 0 && <Rule />}
                <Stack atoms={rest} settings={settings} />
              </div>
              <div className={`reveal grid gap-4 ${film ? "order-1 lg:col-span-7" : "lg:col-span-6"}`}>
                {media.map((m) =>
                  m._type === "img" ? (
                    <PhotoFrame key={m._key} img={m.image} />
                  ) : m._type === "video" ? (
                    <Video key={m._key} url={m.url} className="mx-auto w-full max-w-[640px] lg:max-h-[82vh]" />
                  ) : m._type === "map" ? (
                    <MapEmbed key={m._key} title={m.title} url={m.url} />
                  ) : null,
                )}
              </div>
            </div>
          ));
        }

        // flow
        return shell("bg-paper", (
          <div className="container-x py-20 sm:py-28">
            <Stack atoms={s.atoms} settings={settings} />
          </div>
        ));
      })}
    </>
  );
}

function PhotoFrame({ img }: { img: ImgT }) {
  return (
    <figure data-unveil="" className="media relative aspect-[4/3] lg:aspect-[4/5]">
      <Img image={img} fill loading="lazy" sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
    </figure>
  );
}

/** A closing title on a photo: large, white, words rising in, the last word in the italic serif. */
function SplitWordsHeading({ a }: { a: HeadingAtom }) {
  const level = Math.min(Math.max(a.level || 2, 1), 6);
  const Tag = `h${level}` as "h2";
  return <Tag className="split h-xl max-w-4xl text-white" data-split=""><Words text={a.text} level={Math.min(level, 2)} /></Tag>;
}
