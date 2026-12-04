import Link from "next/link";
import Script from "next/script";
import type { Atom, BeforeAfterAtom, BoxAtom, ButtonAtom, FaqAtom, GalleryAtom, HeadingAtom, Img as ImgT, ListAtom, ReviewsAtom, SiteSettings } from "@/lib/types";
import { RichText } from "@/components/blocks/RichText";
import { ReelVideo } from "@/components/blocks/ReelVideo";
import { Img } from "@/components/ui/Img";
import { Icon } from "@/components/ui/Icon";
import { Carousel } from "@/components/ui/Carousel";
import { ClampText } from "@/components/ui/ClampText";
import { Words } from "@/components/ui/Words";
import { BeforeAfter } from "@/components/ui/BeforeAfter";
import { GalleryFilter } from "@/components/ui/GalleryFilter";
import type { Picker } from "@/lib/photos";
import { LeadForm } from "@/components/forms/LeadForm";
import { QuoteButton } from "@/components/forms/QuoteDialog";

/* ---------- headings ---------- */
const H_CLASS: Record<number, string> = { 1: "h-xl", 2: "h-lg", 3: "h-md", 4: "h-sm", 5: "eyebrow", 6: "eyebrow" };

export function Heading({ a, className = "", dark }: { a: HeadingAtom; className?: string; dark?: boolean }) {
  const level = Math.min(Math.max(a.level || 2, 1), 6);
  const Tag = `h${level}` as "h1";
  const lines = a.text.split("\n");
  const text = lines.map((l, i) => (
    <span key={i}>
      {i > 0 && <br />}
      {l}
    </span>
  ));
  const cls = `${level >= 5 && dark ? "eyebrow-light" : H_CLASS[level]} ${className}`;
  if (level === 2 && !a.href) {
    // Section titles: the words rise into place as the title comes into view
    return <Tag className={`split ${cls}`} data-split=""><Words text={a.text} level={level} /></Tag>;
  }
  return <Tag className={cls}>{a.href ? <SmartLink href={a.href} className="hover:underline">{text}</SmartLink> : text}</Tag>;
}

/* ---------- links and buttons ---------- */
export function SmartLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  if (/^(tel|mailto):|^#/.test(href)) return <a href={href} className={className}>{children}</a>;
  if (/^https?:\/\//.test(href)) return <a href={href} className={className} target="_blank" rel="noopener noreferrer">{children}</a>;
  return <Link href={href} className={className}>{children}</Link>;
}

const GENERIC = /^(learn more|read more|click here|see more|more)$/i;

export function Buttons({ items, dark, className = "", context }: { items: ButtonAtom[]; dark?: boolean; className?: string; context?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      {items.map((b, i) => {
        const tel = b.href?.startsWith("tel:");
        const cls = i === 0 && !tel ? "btn-primary" : dark ? "btn-outline-light" : "btn-outline";
        const generic = GENERIC.test(b.label.trim()) && context;
        const label = (
          <>
            {tel && <Icon name="phone" className="h-3.5 w-3.5" />}
            {/google|goo\.gl/i.test(b.href || "") && <GoogleG className="h-4 w-4" />}
            {b.label}
            {generic && <span className="sr-only">: {context.replace(/:$/, "")}</span>}
            {i === 0 && !tel && <Icon name="arrow" className="h-3.5 w-3.5" />}
          </>
        );
        if (b.formKey && !b.href) return <QuoteButton key={b._key} formKey={b.formKey} className={cls}>{label}</QuoteButton>;
        return <SmartLink key={b._key} href={b.href || "/contact/"} className={cls}>{label}</SmartLink>;
      })}
    </div>
  );
}

/** Icon boxes whose title is the phone number become a plain call link. */
export const isPhoneBox = (a: Atom): boolean => a._type === "box" && !!a.href?.startsWith("tel:") && !a.text;

export function PhoneLink({ a, dark }: { a: BoxAtom; dark?: boolean }) {
  return (
    <a href={a.href} className={`inline-flex min-h-[40px] items-center gap-2.5 text-[13px] font-semibold tracking-[0.08em] ${dark ? "text-white" : "text-ink"} hover:underline`}>
      <Icon name="phone" className="h-4 w-4" />
      {a.title}
    </a>
  );
}

/* ---------- feature boxes: an editorial list of ruled rows (no card grid) ---------- */
export function Boxes({ items, dark, compact = false }: { items: BoxAtom[]; dark?: boolean; compact?: boolean }) {
  return (
    <ol className={`border-b ${dark ? "border-white/15" : "border-line"}`}>
      {items.map((b, i) => {
        const body = (
          <div className={`grid gap-x-8 gap-y-2 border-t py-7 ${dark ? "border-white/15" : "border-line"} ${compact ? "grid-cols-[2.5rem_1fr]" : "grid-cols-[2.5rem_1fr] md:grid-cols-[3rem_minmax(0,5fr)_minmax(0,7fr)]"}`}>
            <span className={`pt-1 font-sans text-[11px] font-semibold tracking-[0.2em] ${dark ? "text-lime-light" : "text-lime-ink"}`} aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
            {b.title && <h3 className={`h-sm ${dark ? "text-white" : "text-ink"} ${b.href ? "group-hover:underline" : ""}`}>{b.title}</h3>}
            <div className={`${compact ? "col-start-2" : "col-start-2 md:col-start-3"} ${b.title ? "" : "md:col-start-2 md:col-span-2"}`}>
              {b.text && <p className={`text-[15.5px] leading-[1.85] ${dark ? "text-white/70" : "text-muted"}`}>{b.text}</p>}
              {!!b.body?.length && <RichText value={b.body} plain className={`mt-3 text-[15px] leading-[1.8] ${dark ? "text-white/70" : "text-muted"} [&_li]:relative [&_li]:pl-5 [&_li]:before:absolute [&_li]:before:left-0 [&_li]:before:top-[0.85em] [&_li]:before:h-px [&_li]:before:w-2.5 [&_li]:before:bg-lime-ink [&_strong]:font-semibold [&_strong]:text-ink [&_ul]:mt-2 [&_ul]:grid [&_ul]:gap-1.5 [&_p+p]:mt-2`} />}
            </div>
          </div>
        );
        return <li key={b._key}>{b.href ? <SmartLink href={b.href} className="group block">{body}</SmartLink> : body}</li>;
      })}
    </ol>
  );
}

/* ---------- lists ---------- */
/** A list item that already holds links in its text cannot be wrapped in another link. */
export const hasLink = (body: ListAtom["items"][number]["body"]) => body.some((b) => ((b as { markDefs?: { _type: string }[] }).markDefs || []).some((d) => d._type === "link"));

export function CheckList({ a, dark }: { a: ListAtom; dark?: boolean }) {
  return (
    <ul className="grid gap-3.5">
      {a.items.map((it) => (
        <li key={it._key} className={`flex gap-4 text-[15.5px] leading-[1.85] ${dark ? "text-white/75" : "text-muted"}`}>
          <span className={`mt-[0.85em] h-px w-3.5 shrink-0 ${dark ? "bg-lime-light" : "bg-lime-ink"}`} aria-hidden="true" />
          <div className="[&_a]:underline [&_a]:decoration-line-deep [&_a]:underline-offset-4 [&_strong]:font-semibold [&_strong]:text-current [&_p]:inline">
            {it.href && !hasLink(it.body) ? <SmartLink href={it.href}><RichText plain value={it.body} /></SmartLink> : <RichText plain value={it.body} />}
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ---------- FAQ ---------- */
export function FaqList({ a }: { a: FaqAtom }) {
  return (
    <div className="grid gap-3">
      {a.items.map((q) => (
        <details key={q._key} className="faq group rounded-[18px] bg-surface px-6 shadow-[0_10px_30px_-24px_rgb(20_24_28/0.45)] ring-1 ring-line/80 transition-shadow open:shadow-[var(--shadow-card)] sm:px-7">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5">
            <span className="font-display text-[16.5px] font-semibold leading-snug tracking-[-0.01em] text-ink">{q.question}</span>
            <span className="faq-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper text-ink transition-transform duration-300" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 5v14M5 12h14" /></svg>
            </span>
          </summary>
          <div className="pb-6 pr-10 text-[15.5px] leading-[1.8] text-muted [&_a]:text-ink [&_a]:underline [&_p+p]:mt-3 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5">
            <RichText plain value={q.answer} />
          </div>
        </details>
      ))}
    </div>
  );
}

/* ---------- reviews: Google reviews as text (no star ratings), in a carousel ---------- */
export function GoogleG({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function Reviews({ a, dark }: { a: ReviewsAtom; dark?: boolean }) {
  return (
    <Carousel label="Google reviews" slideClass="w-[86%] sm:w-[48%] lg:w-[31%]" dark={dark}>
      {a.items.map((r) => (
        <figure key={r._key} className="card flex h-full flex-col p-7">
          <div className="flex items-center justify-between gap-4">
            <figcaption className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper font-display text-[1.2rem] text-ink ring-1 ring-line" aria-hidden="true">{(r.name || "G").trim().charAt(0).toUpperCase()}</span>
              <span>
                {r.name && <span className="block text-[14.5px] font-semibold leading-tight text-ink">{r.name}</span>}
                {r.meta && <span className="block text-[12.5px] text-subtle">{r.meta}</span>}
              </span>
            </figcaption>
            <span className="shrink-0" title="Review on Google"><GoogleG className="h-6 w-6" /><span className="sr-only">Google review</span></span>
          </div>
          <blockquote className="mt-5 text-[15px] leading-[1.8] text-muted">
            <ClampText lines={6}><p className="whitespace-pre-line">{r.text}</p></ClampText>
          </blockquote>
        </figure>
      ))}
    </Carousel>
  );
}

/* ---------- media ---------- */
/** Project photos: a calm carousel of large photos on pages, a tidy grid on the gallery page. */
export function Gallery({ a }: { a: GalleryAtom }) {
  if (a.large) return <GalleryFilter images={a.images} />;
  return (
    <Carousel label="Project photos" slideClass="w-[86%] sm:w-[66%] lg:w-[58%]">
      {a.images.map((im, i) => (
        <figure key={`${im.src}-${i}`}>
          <div className="media relative aspect-[4/3]">
            <Img image={im} fill loading="lazy" sizes="(min-width: 1280px) 600px, (min-width: 640px) 62vw, 84vw" className="object-cover" />
          </div>
        </figure>
      ))}
    </Carousel>
  );
}

export function Video({ url, className = "" }: { url: string; className?: string }) {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  if (yt)
    return (
      <div className={`media relative aspect-video ${className}`}>
        <iframe src={`https://www.youtube-nocookie.com/embed/${yt[1]}`} title="Video" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen className="absolute inset-0 h-full w-full" />
      </div>
    );
  const poster = url.endsWith(".mp4") ? url.replace(/\.mp4$/, "-poster.webp") : undefined;
  const vertical = /vertical/.test(url);
  // Local project footage plays muted on screen like a short film, with pause and sound buttons.
  return <ReelVideo src={url} poster={poster} end={/reel-vertical\.mp4$/.test(url) ? 17.4 : undefined} className={`${vertical ? "aspect-[4/5]" : "aspect-video"} ${className}`} />;
}

export function MapEmbed({ title, url }: { title?: string; url: string }) {
  return (
    <div className="media">
      <iframe src={url} title={title || "Map"} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-[340px] w-full grayscale-[40%] sepia-[8%] sm:h-[420px]" />
    </div>
  );
}

/** Embeds (GoHighLevel forms on the ad pages), kept exactly as on the live site. */
export function HtmlEmbed({ html }: { html: string }) {
  const h = Number((html.match(/data-height="(\d+)"/) || [])[1]) || undefined;
  const clean = html.replace(/<script[\s\S]*?<\/script>/gi, "");
  return (
    <>
      <div id="quote-form" className="w-full scroll-mt-28 [&_iframe]:w-full" style={h ? { minHeight: h } : undefined} dangerouslySetInnerHTML={{ __html: clean.replace(/height:100%/, `height:${h ? `${h}px` : "100%"}`) }} />
      {/leadconnectorhq|msgsndr/.test(html) && <Script src="https://link.msgsndr.com/js/form_embed.js" strategy="lazyOnload" />}
    </>
  );
}

export function FormCard({ formKey, settings, heading, className = "", after, headingClass = "mb-7 !text-[2rem] text-ink", compact = false }: { formKey: string; settings: SiteSettings; heading?: HeadingAtom; dark?: boolean; className?: string; after?: React.ReactNode; headingClass?: string; compact?: boolean }) {
  const form = settings.forms.find((f) => f.formKey === formKey) || settings.forms.find((f) => f.formKey.split(":")[0] === formKey.split(":")[0]);
  if (!form) return null;
  return (
    <div id="quote-form" className={`card scroll-mt-28 p-6 sm:p-9 ${className}`}>
      {heading && <Heading a={heading} className={headingClass} />}
      <LeadForm form={form} compact={compact} />
      {after}
    </div>
  );
}

/* ---------- image cards ("flash cards"), photo tiles and before-and-after ---------- */
/** A box's own photo, or a fitting job photo picked for it. */
const boxPhoto = (b: BoxAtom, pick?: Picker): ImgT | null => b.image || (pick ? pick(b.title || "") : null);

/** Feature boxes as swipeable image cards: photo, number, title and a short text. */
export function FlashCards({ items, pick }: { items: BoxAtom[]; pick?: Picker }) {
  return (
    <Carousel label="Highlights" slideClass="w-[82%] sm:w-[52%] lg:w-[46%] xl:w-[40%]">
      {items.map((b, i) => {
        const img = boxPhoto(b, pick);
        const card = (
          <article className="card flex h-full flex-col overflow-hidden">
            {img && (
              <div className="relative aspect-[4/3] overflow-hidden bg-mist">
                <Img image={img} fill loading="lazy" sizes="(min-width: 1280px) 460px, (min-width: 640px) 52vw, 82vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
              </div>
            )}
            <div className="flex flex-1 flex-col p-6 sm:p-7">
              <span className="font-sans text-[11.5px] font-semibold uppercase tracking-[0.2em] text-lime-ink">{String(i + 1).padStart(2, "0")}</span>
              {b.title && <h3 className="h-sm mt-3 text-ink">{b.title}</h3>}
              {b.text && <ClampText lines={4} className="mt-3 text-[15px] leading-[1.8] text-muted"><p>{b.text}</p></ClampText>}
              {!!b.body?.length && <RichText value={b.body} plain className="mt-3 text-[14.5px] leading-[1.75] text-muted [&_li]:relative [&_li]:pl-4 [&_li]:before:absolute [&_li]:before:left-0 [&_li]:before:top-[0.8em] [&_li]:before:h-px [&_li]:before:w-2.5 [&_li]:before:bg-lime-ink [&_strong]:font-semibold [&_strong]:text-ink [&_ul]:mt-2 [&_ul]:grid [&_ul]:gap-1" />}
            </div>
          </article>
        );
        return b.href ? <SmartLink key={b._key} href={b.href} className="group block h-full">{card}</SmartLink> : <div key={b._key} className="h-full">{card}</div>;
      })}
    </Carousel>
  );
}

/** "Why choose us" boxes as photo tiles with the words over the photo (dark section). */
export function PhotoTiles({ items, pick }: { items: BoxAtom[]; pick?: Picker }) {
  const n = items.length;
  return (
    <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-x-visible sm:px-0 lg:grid-cols-3">
      {items.map((b, i) => {
        const img = boxPhoto(b, pick);
        // Fill the 3-column grid without gaps: 4 or 7 tiles -> first and last span two columns; 5 or 8 -> the last one does
        const big = n >= 4 && ((n % 3 === 1 && (i === 0 || i === n - 1)) || (n % 3 === 2 && i === n - 1));
        return (
          <article key={b._key} className={`relative isolate flex w-[84%] shrink-0 snap-start flex-col overflow-hidden rounded-[18px] p-7 sm:w-auto ${img ? "min-h-[380px] justify-end bg-basalt-soft sm:min-h-[340px]" : "min-h-[260px] justify-between bg-white/[0.04] ring-1 ring-white/10"} ${big ? "lg:col-span-2" : ""}`}>
            {img && <Img image={img} fill loading="lazy" sizes={big ? "(min-width: 1024px) 800px, 100vw" : "(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"} className="-z-20 object-cover" />}
            {img && <div className="absolute inset-0 -z-10 bg-gradient-to-t from-basalt via-basalt/75 to-basalt/10" aria-hidden="true" />}
            <span className={img ? "font-sans text-[11.5px] font-semibold uppercase tracking-[0.2em] text-lime-light" : "font-display text-[3rem] leading-none text-lime-light"}>{String(i + 1).padStart(2, "0")}</span>
            <div className={img ? "" : "mt-8"}>
            {b.title && <h3 className="h-sm mt-2 text-white">{b.title}</h3>}
            {b.text && <ClampText lines={3} dark className="mt-2 text-[14.5px] leading-[1.7] text-white/80"><p>{b.text}</p></ClampText>}
            </div>
          </article>
        );
      })}
    </div>
  );
}

type FeatureItem = { _key: string; title: string; text: string; body: ListAtom["items"][number]["body"] };
/** List items that start with a bold title ("Title: text") can be shown as image cards. */
export const featureItems = (a: Atom): FeatureItem[] | null => {
  if (a._type !== "list") return null;
  const items = a.items.map((it) => {
    const first = it.body[0] as { children?: { text?: string; marks?: string[] }[] } | undefined;
    const lead = first?.children?.[0];
    if (!lead || !(lead.marks || []).includes("strong")) return null;
    const title = (lead.text || "").trim().replace(/:$/, "");
    const rest = (first?.children || []).slice(1).map((c) => c.text || "").join("").replace(/^[:\s]+/, "").trim();
    return title && rest ? { _key: it._key, title, text: rest, body: it.body } : null;
  });
  return items.length >= 2 && items.every(Boolean) ? (items as FeatureItem[]) : null;
};

export function FeatureCards({ a, pick }: { a: ListAtom; pick?: Picker }) {
  const items = featureItems(a) || [];
  const cols = items.length === 2 || items.length === 4 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3";
  return (
    <div className={`grid gap-5 ${cols}`}>
      {items.map((it, i) => {
        const img = pick ? pick(it.title) : null;
        return (
          <article key={it._key} data-reveal="" style={{ "--d": i % 3 } as React.CSSProperties} className="card flex flex-col overflow-hidden">
            {img && <div className="relative aspect-[16/10] bg-mist"><Img image={img} fill loading="lazy" sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" className="object-cover" /></div>}
            <div className="p-6 sm:p-7">
              <span className="font-sans text-[11.5px] font-semibold uppercase tracking-[0.2em] text-lime-ink">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="h-sm mt-2 text-ink">{it.title}</h3>
              {/* The item exactly as written (its links stay); the bold title is shown above instead */}
              <ClampText lines={5} className="mt-3 text-[15px] leading-[1.8] text-muted [&_a]:text-ink [&_a]:underline [&_p>strong:first-child]:sr-only"><RichText value={it.body} plain /></ClampText>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function BeforeAfterRow({ a }: { a: BeforeAfterAtom }) {
  if (a.items.length === 1) return <div className="max-w-3xl"><BeforeAfter before={a.items[0].before} after={a.items[0].after} caption={a.items[0].caption} sizes="(min-width: 1024px) 760px, 100vw" /></div>;
  return (
    <Carousel label="Before and after" slideClass="w-[86%] sm:w-[62%] lg:w-[46%]" controlsAbove controlsClass="justify-end">
      {a.items.map((it) => <BeforeAfter key={it._key} before={it.before} after={it.after} caption={it.caption} />)}
    </Carousel>
  );
}
