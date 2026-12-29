import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { MobileBar } from "@/components/site/MobileBar";
import { Tracking } from "@/components/site/Tracking";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { QuoteProvider } from "@/components/forms/QuoteDialog";
import { JsonLd } from "@/components/blocks/JsonLd";
import { schemaNavName } from "@/content/site";
import { NAV_PHOTOS } from "@/lib/page-photos";
import { getSettings } from "@/lib/content";
import { businessJsonLd, organizationJsonLd, websiteJsonLd } from "@/lib/seo";
import { createPicker } from "@/lib/photos";
import { EARLY_QUOTE_SCRIPT } from "@/lib/early-quote";
import { holdEarlySend } from "@/lib/early-send";
import type { Img } from "@/lib/types";
import Script from "next/script";
import { PreviewBanner } from "@/components/preview/PreviewBanner";
import { ReviewBar } from "@/components/preview/ReviewBar";

/** Public site chrome: header, footer, quote pop-up, sticky mobile bar, tracking, the TTR edit bar and business schema. */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  // A small job photo for a menu item only when its name says what the photo shows
  const pick = createPicker([]);
  const navPhotos: Record<string, Img> = {};
  // picked by the built-in name, so a renamed item (content/site.ts NAV_NAMES) keeps its photo; a photo replaced in lib/page-photos.ts NAV_PHOTOS wins, alt text kept
  for (const item of settings.headerNav) for (const c of item.children || []) {
    const img = pick(schemaNavName(c.href, c.label)), own = NAV_PHOTOS[c.href];
    if (img) navPhotos[c.href] = own ? { ...img, src: own.src, width: own.width, height: own.height, hotspot: null } : img;
  }
  return (
    <QuoteProvider forms={settings.forms} heading={settings.popupHeading}>
      {/* Remembers a "Free Quote" tap made before the scripts load; the pop-up opens it when ready */}
      <script dangerouslySetInnerHTML={{ __html: EARLY_QUOTE_SCRIPT }} />
      {/* The same for Send on a form in the page: kept until the form can send it */}
      <script dangerouslySetInnerHTML={{ __html: holdEarlySend }} />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-lime focus:px-4 focus:py-2 focus:font-medium">Skip to content</a>
      <Header settings={{ businessName: settings.businessName, phone: settings.phone, phoneE164: settings.phoneE164, headerNav: settings.headerNav, headerCta: settings.headerCta, logo: settings.logo, logoLight: settings.logoLight }} navPhotos={navPhotos} />
      <main id="main">{children}</main>
      <Footer settings={settings} />
      <MobileBar phoneE164={settings.phoneE164} ctaLabel={settings.headerCta.label} formKey={settings.headerCta.formKey} />
      <JsonLd data={organizationJsonLd(settings)} />
      <JsonLd data={websiteJsonLd(settings)} />
      <JsonLd data={businessJsonLd(settings)} />
      <Tracking />
      {/* TTR edit bar (SOP site-move): does nothing without the client's private edit link. Public pages only, not /studio.
          Loaded once the page has loaded and the browser is idle, so it never competes with the first view. */}
      <Script src="https://portal.ttrdigitalmarketing.com/api/site/edit/bar" strategy="lazyOnload" />
      <MotionRoot />
      <PreviewBanner />
      <ReviewBar />
    </QuoteProvider>
  );
}
