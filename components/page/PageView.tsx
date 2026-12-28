import Link from "next/link";
import type { Atom, BoxAtom, ButtonAtom, HeadingAtom, Img as ImgT, Page, Section, SiteSettings } from "@/lib/types";
import { RichText } from "@/components/blocks/RichText";
import { Img } from "@/components/ui/Img";
import { ClampText } from "@/components/ui/ClampText";
import { HeroVideo } from "@/components/blocks/HeroVideo";
import { TornEdge } from "@/components/ui/TornEdge";
import { QuoteButton } from "@/components/forms/QuoteDialog";
import { Icon } from "@/components/ui/Icon";
import { formatDate, plainText, readingTime } from "@/lib/site";
import { Buttons, CheckList, FormCard, Heading, HtmlEmbed, PhoneLink, isPhoneBox } from "./atoms";
import { Mascot } from "@/components/site/Mascot";

/** The crew reel, filling every service banner; it loops before its closing logo card */
const REEL = { src: "/images/brand/reel-vertical.mp4", end: 17.4 };
import { Sections, layoutOf, photosIn, splitSections } from "./Sections";
import { createPicker, heroFor, overridePhoto, photoKey, photoTagFor, projectPhotosFor, textMentions, type Picker } from "@/lib/photos";
import { beforeAfterPairs, homeReviewsSection } from "@/lib/content";
import { HomeSections, MotionSections, SplitHeading, isIntroReel, plainWords } from "@/components/home/HomeSections";
import { ScrollVar } from "@/components/motion/ScrollVar";
import { ProcessSteps } from "@/components/home/ProcessSteps";

type Props = { page: Page; settings: SiteSettings };

const isH1 = (a: Atom): a is HeadingAtom => a._type === "hdg" && a.level === 1;

/** Splits off the opening section (the one holding the H1) so it can be shown as the page hero. */
function splitHero(page: Page): { hero?: Section; rest: Section[] } {
  const first = page.sections[0];
  if (first?.atoms.some(isH1)) return { hero: first, rest: page.sections.slice(1) };
  return { rest: page.sections };
}

/**
 * The old pages embedded a Google map searching for the business name. Alpha works from home and
 * has no public address, so that map finds nothing to show; the words beside it stay.
 */
function withoutBusinessMap(sections: Section[]): Section[] {
  return sections.map((s) => (s.atoms.some((a) => a._type === "map" && /Alpha/i.test(a.url)) ? { ...s, atoms: s.atoms.filter((a) => !(a._type === "map" && /Alpha/i.test(a.url))) } : s));
}

/** Drop the photo already shown in the hero from the sections below it. */
function withoutImage(sections: Section[], img?: ImgT | null): Section[] {
  if (!img) return sections;
  let done = false;
  return sections
    .map((s) => ({ ...s, atoms: s.atoms.filter((a) => (done || a._type !== "img" || photoKey(a.image.src) !== photoKey(img.src) ? true : ((done = true), false))) }))
    .filter((s) => s.atoms.length);
}

/** Headings, buttons and the call link that sit in the hero. */
function heroParts(hero: Section) {
  const form = hero.atoms.find((a) => a._type === "form");
  const formHeading = form ? (hero.atoms.find((a, i) => a._type === "hdg" && a.level > 1 && hero.atoms[i + 1] === form) as HeadingAtom | undefined) : undefined;
  const heads = hero.atoms.filter((a): a is HeadingAtom => a._type === "hdg" && a !== formHeading);
  const buttons = hero.atoms.filter((a): a is ButtonAtom => a._type === "btn");
  const phone = hero.atoms.find((a) => isPhoneBox(a)) as BoxAtom | undefined;
  const rest = hero.atoms.filter((a) => !heads.includes(a as HeadingAtom) && !buttons.includes(a as ButtonAtom) && a !== phone && a !== form && a !== formHeading);
  return { form, formHeading, heads, buttons, phone, rest };
}

function HeroHeadings({ heads, dark, display = false }: { heads: HeadingAtom[]; dark?: boolean; display?: boolean }) {
  return (
    <>
      {heads.map((h) => (
        h.level === 1 ? <SplitHeading key={h._key} a={h} onLoad className={`${display ? "h-display" : "h-xl"} max-w-4xl ${dark ? "text-white" : "text-ink"}`} /> : <Heading key={h._key} a={h} dark={dark} className={h.level === 1 ? `${display ? "h-display" : "h-xl"} max-w-4xl ${dark ? "text-white" : "text-ink"}` : h.level >= 5 ? "mb-6" : `mt-5 max-w-3xl !text-[clamp(1.25rem,1.1rem+0.6vw,1.6rem)] ${dark ? "text-white/85" : "text-muted"}`} />
      ))}
    </>
  );
}

/** "By <author>, <role>", the name linked to the author's page. */
function Byline({ page, settings, className }: Props & { className: string }) {
  if (!page.author) return null;
  const role = settings.authors.find((a) => a.slug === page.authorSlug)?.role;
  return <>By {page.authorSlug ? <Link href={`/author/${page.authorSlug}/`} className={`font-semibold ${className} hover:underline`}>{page.author}</Link> : page.author}{role ? `, ${role}` : ""}</>;
}

/** First section under a photo hero: the opening words as a centred statement (ORA-style), or next to the hero's form. */
function Intro({ rest, form, formHeading, settings }: { rest: Atom[]; form?: Atom; formHeading?: HeadingAtom; settings: SiteSettings; pick?: Picker; topic?: string }) {
  if (!rest.length && !form) return null;
  const html = rest.filter((a) => a._type === "html");
  const text = rest.filter((a) => a._type !== "html");
  const centred = !form && !html.length && !text.some((a) => a._type === "list");
  return (
    <section className="bg-paper">
      <div className={`container-x grid items-center gap-12 py-20 sm:py-28 ${form ? "lg:grid-cols-12 lg:gap-16" : ""}`}>
        <div className={form ? "lg:col-span-7" : centred ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
          {centred && <span className="mx-auto mb-9 block h-px w-12 bg-lime-ink/60" aria-hidden="true" />}
          {text.map((a, i) =>
            a._type === "rt" && i === 0 && centred && plainWords(a) ? (
              <ClampText key={a._key} lines={4} className="text-[1.0625rem] leading-[1.8] sm:text-[1.1875rem]">
                <p className="hl relative" style={{ "--n": plainWords(a)!.length } as React.CSSProperties}>
                  <ScrollVar name="--wp" from={0.1} to={0.5} />
                  {plainWords(a)!.map((x, k, all) => <span key={k} style={{ "--w": k } as React.CSSProperties}>{x}{k < all.length - 1 ? " " : ""}</span>)}
                </p>
              </ClampText>
            ) : a._type === "rt" ? (
              <RichText key={a._key} value={a.body} className={`${i === 0 && centred ? "!text-[1.125rem] sm:!text-[1.3125rem] !leading-[1.8] !text-ink-700" : "!text-[1.0625rem] sm:!text-[1.125rem] !leading-[1.85]"} [&>p:first-child]:mt-0 ${i ? "mt-5" : ""}`} />
            ) : a._type === "list" ? (
              <div key={a._key} className="mt-7"><CheckList a={a} /></div>
            ) : null,
          )}
          {centred && <span className="mx-auto mt-10 block h-px w-12 bg-lime-ink/60" aria-hidden="true" />}
          {html.map((a) => a._type === "html" && <div key={a._key} className="mt-8"><HtmlEmbed html={a.html} /></div>)}
        </div>
        {form && form._type === "form" && <div className="lg:col-span-5"><FormCard formKey={form.formKey} settings={settings} heading={formHeading} /></div>}
      </div>
    </section>
  );
}

export function PageView({ page, settings }: Props) {
  const { hero, rest } = splitHero(page);
  const heroImg = heroFor(page.path, page.heroImage);
  // The page photo is only shown at the top when the page opens with its main heading; only then
  // is the same photo left out further down (otherwise it would be missing from the page).
  const sections = withoutBusinessMap(hero ? withoutImage(rest, heroImg) : rest);
  const topic = `${page.title} ${page.path.replace(/[-/]/g, " ")}`;
  const own = [...photosIn(page.sections), ...(heroImg ? [heroImg.src] : [])].map((s) => photoKey(s));
  // A service page's own work: a strip of job photos that show its subject (pool photos on the
  // pool page), and the before-and-after pairs whose caption names it. Photos chosen by eye for
  // the page's cards stay with the cards; nothing already on the page is repeated.
  const h1 = page.sections.flatMap((s) => s.atoms).find((a): a is HeadingAtom => a._type === "hdg" && a.level === 1)?.text || page.title;
  const subject = page.kind === "page" && hero && heroImg && page.path !== "/gallery/" ? photoTagFor(h1) : null;
  const titles = page.sections.flatMap((s) => s.atoms.flatMap((a) => (a._type === "hdg" ? [a.text] : a._type === "box" && a.title ? [a.title] : [])));
  const kept = titles.flatMap((t) => { const o = overridePhoto(t); return o ? [o.src] : []; });
  const hasOwn = (t: string) => page.sections.some((s) => s.atoms.some((a) => a._type === t));
  const strip = subject && !hasOwn("gallery") ? projectPhotosFor(h1, [...own, ...kept]) : [];
  const pairs = subject && !hasOwn("ba") ? beforeAfterPairs().filter((it) => it.caption && textMentions(it.caption, subject) && !own.includes(it.before.src)) : [];
  const extra: Section[] = [];
  if (strip.length >= 3) extra.push({ _key: "own-projects", atoms: [{ _type: "hdg", _key: "own-projects-h", level: 2, text: "Recent Projects" }, { _type: "gallery", _key: "own-projects-g", images: strip }] });
  if (pairs.length) extra.push({ _key: "own-ba", atoms: [{ _type: "hdg", _key: "own-ba-h", level: 2, text: "Before & After" }, { _type: "ba", _key: "own-ba-b", items: pairs }] });
  // Every service page ends its own work with the client reviews the home page shows
  const reviews = subject && !hasOwn("reviews") ? homeReviewsSection() : null;
  if (reviews) extra.push({ ...reviews, _key: "own-reviews", anchor: undefined });
  const pick = createPicker([...own, ...strip.map((i) => i.src), ...pairs.flatMap((it) => [it.before.src, it.after.src])]);
  if (!hero) {
    return (
      <div className="pt-20">
        <MotionSections sections={sections} settings={settings} pick={pick} topic={topic} closingImg={heroImg} />
      </div>
    );
  }
  const { form, formHeading, heads, buttons, phone, rest: heroRest } = heroParts(hero);
  const INTRO = ["rt", "list", "html"];
  const introAtoms = heroRest.filter((a) => INTRO.includes(a._type));
  const others = heroRest.filter((a) => !INTRO.includes(a._type));
  const main = others.length ? [{ _key: `${hero._key}-more`, atoms: others }, ...sections] : sections;
  // A page from the TTR OS content engine that names its author shows them under its heading, as the articles do
  const byline = page.kind === "page" && page.author ? <p className="hero-fade mt-7 text-[15px] text-white/85"><Byline page={page} settings={settings} className="text-white" /></p> : null;
  // The page's own work goes before its closing questions and call to action
  let tail = main.length;
  while (tail > 0 && ["faq", "cta"].includes(layoutOf(main[tail - 1], tail === main.length))) tail--;
  const below = extra.length ? [...main.slice(0, tail), ...extra, ...main.slice(tail)] : main;

  if (page.path === "/gallery/") {
    // Gallery: no photo banner. The page opens on its own heading, with the page name (the H1) as a small line above it.
    return (
      <>
        <section data-hero="dark" className="-mb-14 bg-coal pt-20 text-white sm:-mb-16">
          <div className="container-x pt-10 sm:pt-12">
            {heads.filter((h) => h.level === 1).map((h) => <h1 key={h._key} className="font-sans text-[12px] font-semibold uppercase tracking-[0.2em] text-lime-light">{h.text}</h1>)}
          </div>
        </section>
        <MotionSections sections={below} settings={settings} pick={pick} topic={topic} closingImg={heroImg} />
      </>
    );
  }

  if (!heroImg) {
    // No photo (thank-you, legal and list pages): a dark band with the heading and opening text.
    return (
      <>
        <section data-hero="dark" className="bg-basalt pt-20 text-white">
          <div className="container-x py-16 sm:py-24">
            <HeroHeadings heads={heads} dark />
            {byline}
            {introAtoms.map((a) => a._type === "rt" ? <RichText key={a._key} value={a.body} plain className="mt-7 max-w-2xl text-[1.0625rem] leading-[1.85] text-white/75 [&_a]:text-white [&_a]:underline [&_p+p]:mt-3" /> : a._type === "list" ? <div key={a._key} className="mt-7 max-w-2xl"><CheckList a={a} dark /></div> : null)}
            {buttons.length > 0 && <Buttons items={buttons} dark className="mt-10" />}
            {phone && <div className="mt-6"><PhoneLink a={phone} dark /></div>}
          </div>
        </section>
        {(form || introAtoms.some((a) => a._type === "html")) && <Intro rest={introAtoms.filter((a) => a._type === "html")} form={form} formHeading={formHeading} settings={settings} />}
        <MotionSections sections={below} settings={settings} pick={pick} topic={topic} closingImg={heroImg} />
      </>
    );
  }

  return (
    <>
      <section data-hero="dark" className="relative isolate flex min-h-[max(560px,min(88svh,880px))] items-end overflow-hidden bg-basalt pt-20 text-white">
        <ScrollVar name="--hp" mode="leave" />
        {/* The whole banner is the crew reel; the page's own photo shows until it plays */}
        <div className="hero-media absolute inset-0 -z-10">
          <Img image={heroImg} fill preload fetchPriority="high" quality={65} sizes="100vw" className="-z-20 object-cover" />
          <HeroVideo src={REEL.src} end={REEL.end} position="object-[50%_42%]" />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-basalt/90 via-basalt/45 to-basalt/10" aria-hidden="true" />
        {/* The banner ends on a straight edge; the words and buttons keep clear space under them */}
        <div className="container-x grid w-full gap-10 pb-16 sm:pb-20 lg:grid-cols-12 lg:items-end lg:pb-24">
          <div className="hero-copy lg:col-span-8">
            <Mascot className="hero-mascot mb-6 h-16 w-auto text-white drop-shadow-[0_8px_24px_rgb(0_0_0/0.45)] sm:h-20" />
            <HeroHeadings heads={heads} dark />
            {byline}
            <span className="hero-fade mt-7 block h-px w-16 bg-white/50" aria-hidden="true" />
            {buttons.length > 0 || phone ? (
              <div className="hero-fade mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
                {buttons.length > 0 && <Buttons items={buttons} dark />}
                {phone && <PhoneLink a={phone} dark />}
              </div>
            ) : (
              /* A banner with no call to action of its own gets the header's quote button and the phone */
              <div className="hero-fade mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
                <QuoteButton formKey={settings.headerCta.formKey} className="btn-primary">{settings.headerCta.label}<Icon name="arrow" className="h-3.5 w-3.5" /></QuoteButton>
                <a href={`tel:${settings.phoneE164}`} className="inline-flex items-center gap-2 text-[15px] font-semibold text-white/90 hover:text-white"><Icon name="phone" className="h-4 w-4" />{settings.phone}</a>
              </div>
            )}
          </div>
          <div className="relative hidden lg:col-span-4 lg:block" aria-hidden="true">
            <Mascot mono className="pointer-events-none absolute -right-24 bottom-[-6rem] h-[560px] w-auto text-white/[0.07]" />
          </div>
        </div>
      </section>
      <Intro rest={introAtoms} form={form} formHeading={formHeading} settings={settings} pick={pick} topic={topic} />
      <MotionSections sections={below} settings={settings} pick={pick} topic={topic} closingImg={heroImg} />
    </>
  );
}

/**
 * Home: the live banner video full width under the header with the H1, then Alpha's own crew
 * reel straight after it, then the story. The banner's quote form moves to the dark closing
 * section next to the final call to action.
 */
export function HomeView({ page, settings }: Props) {
  const { hero, rest } = splitHero(page);
  if (!hero) return <PageView page={page} settings={settings} />;
  const { form, heads, buttons, phone, rest: heroRest } = heroParts(hero);
  const poster = settings.heroPoster;
  const sections = splitSections(heroRest.length ? [{ _key: `${hero._key}-more`, atoms: heroRest }, ...rest] : rest);
  const last = sections[sections.length - 1];
  const closing = last && layoutOf(last, true) === "cta" ? last : undefined;
  const body = closing ? sections.slice(0, -1) : sections;
  return (
    <>
      {/* Banner after the live site's: the video behind the headline. It ends on a straight edge,
          with the light opening section right under it */}
      <section data-hero="dark" className="relative isolate flex min-h-[min(92svh,860px)] items-center overflow-hidden bg-coal pt-20 text-white">
        <ScrollVar name="--hp" mode="leave" />
        <div className="hero-media absolute inset-0 -z-10">
          {poster && <Img image={poster} fill preload fetchPriority="high" quality={65} sizes="100vw" className="-z-20 object-cover" />}
          {settings.heroVideoUrl && <HeroVideo src={settings.heroVideoUrl} />}
        </div>
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(16_20_24/0.8)_0%,rgb(16_20_24/0.5)_50%,rgb(16_20_24/0.15)_100%)]" aria-hidden="true" />
        <div className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-coal/60 to-transparent" aria-hidden="true" />
        <div className="container-x w-full pb-20 pt-12 sm:pb-24 lg:pb-28">
          <div className="hero-copy max-w-3xl text-center lg:text-left">
            <span className="hero-fade mx-auto mb-7 block h-1 w-14 rounded-full bg-lime lg:mx-0" aria-hidden="true" />
            {heads.map((h) => (h.level === 1 ? <SplitHeading key={h._key} a={h} onLoad accent={false} className="mx-auto max-w-[15ch] font-display text-[clamp(2.4rem,1.5rem+3.2vw,4.6rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-white [text-shadow:0_2px_24px_rgb(0_0_0/0.3)] lg:mx-0" /> : <HeroHeadings key={h._key} heads={[h]} dark display />))}
            <div className="hero-fade mt-9 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              {/* The quote button (opens the same form the header button opens) and one phone link */}
              <QuoteButton formKey={(form && form._type === "form" && form.formKey) || settings.headerCta.formKey} className="btn-primary">{settings.headerCta.label}<Icon name="arrow" className="h-3.5 w-3.5" /></QuoteButton>
              {phone ? <PhoneLink a={phone} dark /> : buttons.some((b) => b.href?.startsWith("tel:")) ? <Buttons items={buttons.filter((b) => b.href?.startsWith("tel:")).slice(0, 1)} dark /> : <a href={`tel:${settings.phoneE164}`} className="btn text-white ring-1 ring-white/40 hover:ring-white"><Icon name="phone" className="h-4 w-4" />{settings.phone}</a>}
            </div>
          </div>
        </div>
      </section>
      {/* The light opening section (crew reel and the opening words) sits right under the banner; the lime word band follows it */}
      {(() => {
        const pick = createPicker([...photosIn(page.sections), ...(settings.heroPoster ? [settings.heroPoster.src] : [])]);
        const band = <GiantBand words={settings.headerNav.flatMap((n) => (n.children?.length ? n.children.map((c) => c.label) : []))} />;
        const opening = body[0] && isIntroReel(body[0]) ? body[0] : undefined;
        return opening ? (
          <>
            <HomeSections sections={[opening]} settings={settings} pick={pick} introLight />
            {band}
            <HomeSections sections={body.slice(1)} settings={settings} pick={pick} />
          </>
        ) : (
          <>
            {band}
            <HomeSections sections={body} settings={settings} pick={pick} />
          </>
        );
      })()}
      {closing && <Closing section={closing} settings={settings} />}
    </>
  );
}

/** Dark closing section: the final call to action next to the quote form card. */
function Closing({ section, settings }: { section?: Section; form?: Atom; formHeading?: HeadingAtom; settings: SiteSettings }) {
  const heads = section?.atoms.filter((a): a is HeadingAtom => a._type === "hdg") || [];
  const rts = section?.atoms.filter((a) => a._type === "rt") || [];
  const btns = section?.atoms.filter((a): a is ButtonAtom => a._type === "btn") || [];
  return (
    <section className="relative isolate overflow-hidden bg-lime text-coal">
      <TornEdge flip className="absolute inset-x-0 top-[-1px] text-paper" />
      <div className="container-x py-28 text-center sm:py-36">
        {heads.map((h) => <SplitHeading key={h._key} a={h} accent={false} className="h-display mx-auto max-w-[18ch] text-coal" />)}
        {rts.map((r) => r._type === "rt" && <RichText key={r._key} value={r.body} plain className="mx-auto mt-7 max-w-2xl text-[17px] leading-[1.75] text-coal/80 [&_a]:underline [&_p+p]:mt-3" />)}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          {btns.map((b) => b.formKey && !b.href ? <QuoteButton key={b._key} formKey={b.formKey} className="btn bg-coal text-white hover:bg-ink-700">{b.label}<Icon name="arrow" className="h-3.5 w-3.5" /></QuoteButton> : <a key={b._key} href={b.href} className="btn bg-coal text-white hover:bg-ink-700">{b.label}</a>)}
          <a href={`tel:${settings.phoneE164}`} className="btn text-coal ring-1 ring-coal/40 hover:ring-coal"><Icon name="phone" className="h-4 w-4" />{settings.phone}</a>
        </div>
      </div>
    </section>
  );
}

type PostLite = Pick<Page, "title" | "path" | "date" | "author" | "authorSlug" | "excerpt" | "featuredImage" | "heroImage">;

export function PostCard({ post, level = 2 }: { post: PostLite & { minutes?: number }; level?: 2 | 3 }) {
  const H = `h${level}` as "h2";
  const img = heroFor(post.path, post.featuredImage || post.heroImage);
  return (
    <article className="card group flex flex-col overflow-hidden">
      {img && (
        <Link href={post.path} className="relative block aspect-[16/10] overflow-hidden bg-mist" tabIndex={-1} aria-hidden="true">
          <Img image={{ ...img, alt: "" }} fill loading="lazy" sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
        </Link>
      )}
      <div className="flex flex-1 flex-col p-7">
        <H className="h-sm text-ink"><Link href={post.path} className="hover:underline">{post.title}</Link></H>
        {post.excerpt && <p className="mt-3 line-clamp-3 text-[15px] leading-[1.8] text-muted">{post.excerpt}</p>}
        <p className="mt-auto pt-6 font-sans text-[11.5px] font-semibold uppercase tracking-[0.16em] text-subtle">
          {post.author}{post.date ? ` · ${formatDate(post.date)}` : ""}{post.minutes ? ` · ${post.minutes} min read` : ""}
        </p>
      </div>
    </article>
  );
}

function AuthorBox({ author, settings }: { author?: SiteSettings["authors"][number]; settings: SiteSettings }) {
  if (!author?.bio) return null;
  return (
    <aside className="card mt-16 p-8 sm:p-10">
      <h2 className="h-md text-ink"><Link href={`/author/${author.slug}/`} className="hover:underline">{author.name}</Link></h2>
      {author.role && <p className="mt-2 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-lime-ink">{author.role}</p>}
      <p className="mt-5 text-[15.5px] leading-[1.85] text-muted">{author.bio}</p>
      <p className="mt-5 text-[13px] text-subtle">{settings.businessName}</p>
    </aside>
  );
}

export function PostView({ page, settings, related }: Props & { related: PostLite[] }) {
  const author = settings.authors.find((a) => a.slug === page.authorSlug);
  const words = plainText(page.sections.flatMap((s) => s.atoms).flatMap((a) => (a._type === "rt" ? a.body : [])) as never);
  const minutes = readingTime(words);
  const img = heroFor(page.path, page.featuredImage || page.heroImage);
  const cat = page.categories?.[0];
  return (
    <article className="bg-surface pt-20">
      <header className="container-x pb-12 pt-14 sm:pt-20">
        <div className="mx-auto max-w-4xl text-center">
          {cat && <Link href={`/category/${cat}/`} className="eyebrow hover:text-ink">{cat === "blog" ? "Blog" : "Uncategorized"}</Link>}
          <h1 className="h-xl mt-7 text-ink">{page.title}</h1>
          <p className="mt-7 text-[15px] text-muted">
            <Byline page={page} settings={settings} className="text-ink" />
          </p>
          <p className="mt-2 font-sans text-[11.5px] font-semibold uppercase tracking-[0.16em] text-subtle">
            {page.date && <time dateTime={page.date}>{formatDate(page.date)}</time>} · {minutes} min read
          </p>
        </div>
      </header>
      {img && (
        <div className="container-x">
          <div className="media relative aspect-[16/9] lg:aspect-[21/9]">
            <Img image={img} fill preload fetchPriority="high" quality={65} sizes="(min-width: 1280px) 1200px, calc(100vw - 40px)" className="object-cover" />
          </div>
        </div>
      )}
      <div className="container-x py-16 sm:py-24">
        <div className="mx-auto max-w-[700px]">
          {page.sections.map((s) =>
            s.atoms.map((a) => (a._type === "rt" ? <RichText key={a._key} value={a.body} /> : <div key={a._key} className="my-10"><Sections sections={[{ _key: a._key, atoms: [a] }]} settings={settings} numbered={false} /></div>)),
          )}
          <AuthorBox author={author} settings={settings} />
        </div>
      </div>
      {related.length > 0 && (
        <section className="border-t border-line/70 bg-paper">
          <div className="container-x py-20 sm:py-24">
            <h2 className="h-lg mb-12 text-ink">More from the blog</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{related.map((p) => <PostCard key={p.path} post={p} level={3} />)}</div>
          </div>
        </section>
      )}
    </article>
  );
}

export function ArchiveView({ page, settings, posts }: Props & { posts: (PostLite & { minutes?: number })[] }) {
  const hasH1 = page.sections.some((s) => s.atoms.some(isH1));
  const level = page.archive === "author" ? 3 : 2;
  const author = settings.authors[0];
  return (
    <>
      {hasH1 ? (
        <PageView page={{ ...page, heroImage: null }} settings={settings} />
      ) : (
        <section data-hero="dark" className="bg-basalt pt-20 text-white">
          <div className="container-x py-16 sm:py-24">
            <h1 className="h-xl max-w-4xl text-white">{page.heading || page.title}</h1>
            {page.sections.map((s) => s.atoms.map((a) => a._type === "rt" && <RichText key={a._key} value={a.body} plain className="mt-7 max-w-2xl text-[1.0625rem] leading-[1.85] text-white/75" />))}
            {page.archive !== "author" && author && (
              <Link href={`/author/${author.slug}/`} className="mt-9 inline-flex flex-col rounded-2xl px-5 py-3.5 text-[14px] ring-1 ring-white/20 transition-colors hover:bg-white/5">
                <span className="font-semibold text-white">{author.name}</span>
                <span className="text-white/60">{author.role}</span>
              </Link>
            )}
          </div>
        </section>
      )}
      <section className="bg-paper">
        <div className="container-x py-16 sm:py-24">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{posts.map((p) => <PostCard key={p.path} post={p} level={level} />)}</div>
        </div>
      </section>
    </>
  );
}

/** Giant service names drifting across the screen (the live menu's own labels; decorative, so hidden from screen readers). */
function GiantBand({ words }: { words: string[] }) {
  const list = [...new Set(words)].slice(0, 8);
  if (!list.length) return null;
  return (
    <div className="marquee overflow-hidden bg-lime py-8 sm:py-11" aria-hidden="true">
      <div className="marquee-track" style={{ "--dur": "60s" } as React.CSSProperties}>
        {[0, 1].map((c) => (
          <div key={c} className="flex shrink-0 items-center">
            {list.map((w) => <span key={`${c}${w}`} className="giant flex items-center whitespace-nowrap pr-12">{w}<span className="ml-12 h-3 w-3 rounded-full bg-coal sm:h-4 sm:w-4" /></span>)}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- thank-you pages (after a quote form) ---------- */

/** The site's own thank-you pages (each quote form's); not the ad landing pages' thank-yous, which keep their own layout. */
export const isThankYou = (path: string) => /^\/thank-you(-[a-z-]+)?\/$/.test(path) && path !== "/thank-you-lp/";

/** Popular reading for someone waiting for the call (real posts on the site). */
const THANK_YOU_POSTS = ["/blog/patio-installation-cost-connecticut-cost-guide/", "/blog/best-patio-materials-connecticut/", "/blog/leaning-retaining-wall-repair-or-rebuild-connecticut/"];

const THANK_YOU_STEPS = [
  { key: "read", title: "We read your request", text: "We look over what you told us about your project." },
  { key: "call", title: "We call you", text: "Someone from Alpha Hardscapes calls you to talk through the details." },
  { key: "plan", title: "We plan the next step together", text: "We agree on what happens next for your project." },
];

/**
 * After a quote request: one thank-you heading on a real project photo, what happens next, a call button for
 * anyone in a hurry, recent work, the reviews the home page shows and a few things to read. Built only from the
 * site's own pieces (banner, process steps, call band, photo tiles, review strip, post cards). Noindex as before.
 */
export function ThankYouView({ page, settings, posts }: Props & { posts: PostLite[] }) {
  const heads = page.sections.flatMap((s) => s.atoms).filter(isH1);
  // Alpha's own project photos: a patio for the banner, then a mix of their work for the strip
  const hero = projectPhotosFor("Patios", [], 1)[0];
  const used = hero ? [hero.src] : [];
  const strip = ["Patios", "Retaining Walls", "Outdoor Kitchens", "Fire Pits", "Stone Steps", "Walkways"]
    .flatMap((t) => projectPhotosFor(t, used, 2))
    .filter((img, i, all) => all.findIndex((x) => x.src === img.src) === i)
    .slice(0, 8);
  const reading = THANK_YOU_POSTS.map((p) => posts.find((x) => x.path === p)).filter((p): p is PostLite => Boolean(p));
  const reviews = homeReviewsSection();
  return (
    <>
      <section data-hero="dark" className="relative isolate flex min-h-[max(520px,min(72svh,760px))] items-end overflow-hidden bg-basalt pt-20 text-white">
        {hero && (
          <div className="absolute inset-0 -z-10">
            <Img image={hero} fill preload fetchPriority="high" quality={65} sizes="100vw" className="object-cover" />
          </div>
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-basalt/90 via-basalt/50 to-basalt/20" aria-hidden="true" />
        <div className="container-x grid w-full gap-10 pb-16 sm:pb-20 lg:grid-cols-12 lg:items-end lg:pb-24">
          <div className="lg:col-span-8">
            <Mascot className="hero-mascot mb-6 h-16 w-auto text-white drop-shadow-[0_8px_24px_rgb(0_0_0/0.45)] sm:h-20" />
            <HeroHeadings heads={heads.length ? heads : [{ _type: "hdg", _key: "h1", level: 1, text: page.title }]} dark />
            <span className="hero-fade mt-7 block h-px w-16 bg-white/50" aria-hidden="true" />
            <p className="hero-fade mt-7 max-w-xl text-[1.0625rem] leading-[1.8] text-white/85">We have your request and will reach out to talk through your project.</p>
          </div>
        </div>
      </section>

      <section className="theme-light bg-mist">
        <ProcessSteps head={<h2 className="h-xl text-ink">What happens next</h2>} steps={THANK_YOU_STEPS} />
      </section>

      {/* The call band (as the closing section): the tel: link fires phone_call_click */}
      <section className="relative isolate overflow-hidden bg-lime text-coal">
        <div className="container-x py-20 text-center sm:py-28">
          <h2 className="h-display mx-auto max-w-[18ch] text-coal">Need us sooner?</h2>
          <div className="mt-10 flex justify-center">
            <a href={`tel:${settings.phoneE164}`} className="btn bg-coal !h-16 !gap-3 !px-9 !text-[15px] text-white hover:bg-ink-700 sm:!h-[4.5rem] sm:!px-12 sm:!text-[17px]">
              <Icon name="phone" className="h-5 w-5" />Call {settings.phone}
            </a>
          </div>
        </div>
      </section>

      {strip.length >= 6 && (
        <section className="bg-surface py-24 sm:py-32">
          <div className="container-x">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
              <h2 className="h-xl text-ink">Recent projects</h2>
              <Link href="/gallery/" className="link-arrow">See the gallery <Icon name="arrow" className="h-3.5 w-3.5" /></Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {strip.map((img) => (
                <Link key={img.src} href="/gallery/" className="group relative block aspect-[4/3] overflow-hidden rounded-[18px] bg-mist">
                  <Img image={img} fill loading="lazy" sizes="(min-width: 1024px) 300px, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {reviews && <MotionSections sections={[{ ...reviews, _key: "ty-reviews", anchor: undefined }]} settings={settings} pick={createPicker([])} />}

      {reading.length > 0 && (
        <section className="bg-paper py-24 sm:py-32">
          <div className="container-x">
            <h2 className="h-xl mb-12 text-ink">While you wait</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{reading.map((p) => <PostCard key={p.path} post={p} level={3} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}
