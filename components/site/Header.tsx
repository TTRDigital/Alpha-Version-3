"use client";

import Link from "next/link";
import { Mascot } from "@/components/site/Mascot";
import Image from "next/image";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { QuoteButton } from "@/components/forms/QuoteDialog";
import type { Img as ImgT, NavItem, SiteSettings } from "@/lib/types";
import { Img } from "@/components/ui/Img";

type Props = { settings: Pick<SiteSettings, "businessName" | "phone" | "phoneE164" | "headerNav" | "headerCta" | "logo" | "logoLight">; navPhotos?: Record<string, ImgT> };

const isActive = (item: NavItem, path: string): boolean => item.href === path || (item.children || []).some((c) => isActive(c, path));

/** Fixed white header with the live site's menu (same items and links), uppercase and tracked, with the quote button as a pill. */
export function Header({ settings, navPhotos = {} }: Props) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  // The desktop dropdowns open on hover and keyboard focus. After a click (and on a page change) they
  // close at once and stay closed until the pointer leaves the menu, so a chosen page is not hidden by it.
  const [dismissed, setDismissed] = useState(false);
  if (pathname !== lastPath) { setLastPath(pathname); setOpen(false); setDismissed(true); }
  const choose = (e: React.MouseEvent) => {
    if (!(e.target as HTMLElement).closest("a")) return;
    setDismissed(true);
    (document.activeElement as HTMLElement | null)?.blur?.();
  };

  const [heroDark, setHeroDark] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // Pages that open with a dark photo or video: the header sits on it, clear, until the page scrolls
  useEffect(() => {
    const id = requestAnimationFrame(() => setHeroDark(!!document.querySelector('main [data-hero="dark"]')));
    return () => cancelAnimationFrame(id);
  }, [pathname]);
  const over = heroDark && !scrolled && !open;
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => { document.documentElement.style.overflow = ""; };
  }, [open]);

  const logo = settings.logo ?? { src: "/images/brand/logo.webp", alt: settings.businessName, width: 420, height: 59 };
  const tel = `tel:${settings.phoneE164}`;

  return (
    <>
      <header data-over={over || undefined} className={`group/hdr fixed inset-x-0 top-0 z-40 border-b transition-[background-color,box-shadow,border-color] duration-500 ${over ? "border-white/10 bg-transparent" : "border-line bg-coal/80 backdrop-blur-xl"} ${scrolled || open ? "shadow-[0_20px_40px_-30px_rgb(0_0_0/0.9)]" : ""}`}>
        <div className="container-x flex h-20 items-center justify-between gap-6">
          <Link href="/" className="shrink-0" aria-label={`${settings.businessName} home`}>
            {/* The logo as the mascot (lime head, white jaw, the jaw moving now and then) beside the wordmark */}
            <span className="flex items-center gap-2.5">
              <Mascot className="h-8 w-auto text-white sm:h-9" />
              {/* Shown at most 20 px tall (about 192 px wide): sized to that, the browser gets a 256 or 384 px copy instead of the whole 499 px file (PageSpeed: image delivery). */}
              <Image src="/images/brand/wordmark-light.webp" alt={logo.alt || settings.businessName} width={192} height={20} className="h-[18px] w-auto brightness-0 invert sm:h-5" />
            </span>
          </Link>

          <nav className="hidden items-center gap-6 xl:flex" aria-label="Main">
            {settings.headerNav.map((item) => (
              <div key={item.label} className="group relative" onMouseEnter={() => setDismissed(false)} onMouseLeave={() => setDismissed(false)}>
                {item.href === "#" ? (
                  <button type="button" className={navCls(isActive(item, pathname), over)} aria-haspopup="true">{item.label}<Chevron /></button>
                ) : (
                  <Link href={item.href} className={navCls(isActive(item, pathname), over)}>{item.label}{item.children?.length ? <Chevron /> : null}</Link>
                )}
                {!!item.children?.length && (
                  <div onClick={choose} className={`invisible absolute left-1/2 top-full z-50 -translate-x-1/2 pt-4 opacity-0 transition-opacity duration-200 ${dismissed ? "" : "group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"}`}>
                    {item.children.some((c) => navPhotos[c.href]) ? (
                      /* Services: a white panel of photo tiles, one per service */
                      <div className={`grid gap-1 rounded-[22px] bg-white p-3 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.45)] ring-1 ring-black/10 ${item.children.length > 4 ? "w-[760px] grid-cols-3" : "w-[520px] grid-cols-2"}`}>
                        {item.children.map((c) => (
                          <div key={c.href} className="rounded-2xl p-2 transition-colors hover:bg-[#f3f4f1]">
                            <Link href={c.href} className="group/card block">
                              {navPhotos[c.href] && (
                                <span className="relative mb-2.5 block aspect-[16/10] overflow-hidden rounded-xl bg-[#e9ebe6]">
                                  <Img image={{ ...navPhotos[c.href], alt: navPhotos[c.href].alt || c.label }} fill sizes="240px" loading="lazy" className="object-cover transition-transform duration-500 group-hover/card:scale-[1.04]" />
                                </span>
                              )}
                              <span className={`block px-1 text-[14px] font-semibold ${c.href === pathname ? "text-[#141a1e]" : "text-[#141a1e]/85"}`}>{c.label}</span>
                            </Link>
                            {!!c.children?.length && (
                              <span className="mt-1 flex flex-wrap gap-x-3 px-1">
                                {c.children.map((g) => <Link key={g.href} href={g.href} className="text-[12.5px] text-[#5b645f] underline-offset-4 hover:text-[#141a1e] hover:underline">{g.label}</Link>)}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      /* Pages without a photo (About, Service Areas...): a plain white list, the live site's kind of menu */
                      <ul className="w-[260px] rounded-[18px] bg-white p-2 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.45)] ring-1 ring-black/10">
                        {item.children.map((c) => (
                          <li key={c.href}>
                            <Link href={c.href} className={`block rounded-xl px-4 py-2.5 text-[14px] font-semibold transition-colors hover:bg-[#f3f4f1] ${c.href === pathname ? "text-[#141a1e]" : "text-[#141a1e]/85"}`}>{c.label}</Link>
                            {!!c.children?.length && (
                              <ul className="mb-1 pl-4">
                                {c.children.map((g) => <li key={g.href}><Link href={g.href} className="block rounded-lg px-4 py-1.5 text-[13px] text-[#5b645f] transition-colors hover:bg-[#f3f4f1] hover:text-[#141a1e]">{g.label}</Link></li>)}
                              </ul>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {/* The phone number at the top: the number from laptop width up, the icon alone on tablets; phones have the call bar at the bottom, so the header there is the logo and the menu */}
            <a href={tel} className={`hidden items-center gap-2 whitespace-nowrap text-[13px] font-semibold tracking-[0.06em] md:inline-flex ${over ? "text-white hover:text-lime" : "text-ink hover:text-muted"}`} aria-label={`Call ${settings.phone}`}>
              <Icon name="phone" className="h-4 w-4" /><span className="hidden xl:inline">{settings.phone}</span>
            </a>
            <QuoteButton formKey={settings.headerCta.formKey} className="btn-primary !h-10 whitespace-nowrap !px-5 !text-[11px] max-md:!hidden">{settings.headerCta.label}</QuoteButton>
            <button type="button" onClick={() => setOpen((o) => !o)} className={`-mr-2 rounded-full p-2.5 xl:hidden ${over ? "text-white" : "text-ink"}`} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"}>
              <Icon name={open ? "close" : "menu"} className="h-6 w-6" />
            </button>
          </div>
        </div>
      </header>

      <div id="mobile-menu" className={`fixed inset-0 z-30 overflow-y-auto bg-paper pt-20 transition-opacity duration-200 xl:hidden ${open ? "opacity-100" : "pointer-events-none invisible opacity-0"}`}>
        <nav className="container-x py-6" aria-label="Mobile">
          <ul className="divide-y divide-line border-b border-line">
            {settings.headerNav.map((item) => (
              <li key={item.label} className="py-3">
                {item.href === "#" ? <p className="h-sm py-2">{item.label}</p> : <Link href={item.href} className="h-sm block py-2">{item.label}</Link>}
                {!!item.children?.length && (
                  <ul className="grid gap-0.5 pb-2 pl-1">
                    {item.children.flatMap((c) => [c, ...(c.children || []).map((g) => ({ ...g, sub: true }))]).map((c) => (
                      <li key={c.href}><Link href={c.href} className={`block py-1.5 text-[15.5px] text-muted hover:text-ink ${"sub" in c ? "pl-4" : ""}`}>{c.label}</Link></li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-8 grid gap-3">
            <QuoteButton formKey={settings.headerCta.formKey} className="btn-primary w-full">{settings.headerCta.label}</QuoteButton>
            <a href={tel} className="btn-outline w-full"><Icon name="phone" className="h-4 w-4" />{settings.phone}</a>
          </div>
        </nav>
      </div>

    </>
  );
}

function Chevron() {
  return <svg viewBox="0 0 12 8" className="ml-1.5 inline h-2 w-2.5 opacity-60" aria-hidden="true"><path d="M1 1l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>;
}

function navCls(active: boolean, over = false) {
  const tone = over ? (active ? "text-white" : "text-white/80 hover:text-white") : active ? "text-ink" : "text-ink/70 hover:text-ink";
  return `inline-flex items-center whitespace-nowrap py-2 text-[11.5px] font-semibold uppercase tracking-[0.14em] transition-colors duration-500 ${tone}`;
}
