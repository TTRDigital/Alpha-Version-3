"use client";

import { useEffect } from "react";
import { captureAttribution } from "@/lib/attribution";
import { ga4Event } from "@/lib/ga4";

const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID?.trim() || "GTM-PNTJLP8M";
const TTR_SITE_KEY = process.env.NEXT_PUBLIC_TTR_SITE_KEY?.trim() || "";
/**
 * The TTR OS tracker script's version (its address, /api/site/script/<version>: the first 12 hex of the script's
 * sha256; an older version still gets today's script). Not secret and the same for every site; the per-site value is
 * the site key, which goes in data-site. NEXT_PUBLIC_TTR_SCRIPT_ID only overrides it.
 */
const TTR_SCRIPT_ID = process.env.NEXT_PUBLIC_TTR_SCRIPT_ID?.trim() || "5a23a7758595";
const TTR_OS_URL = (process.env.NEXT_PUBLIC_TTR_OS_URL?.trim() || "https://portal.ttrdigitalmarketing.com").replace(/\/$/, "");
/** Staging and previews do not send analytics unless this is set to 1 (so test visits do not count). */
const ON_STAGING = process.env.NEXT_PUBLIC_TRACKING_ON_STAGING === "1";

/** What counts as the visitor starting to use the page (loads the tags at once). */
const WAKE = ["scroll", "pointerdown", "touchstart", "keydown", "mousemove", "wheel"] as const;
/** With no interaction, the tags load this long after the page's load event. */
const GTM_DELAY_MS = 4000;

function addScript(src: string, id: string, attrs: Record<string, string> = {}) {
  if (document.getElementById(id)) return;
  const s = document.createElement("script");
  s.id = id;
  s.src = src;
  s.async = true;
  for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
  document.head.appendChild(s);
}

/**
 * Google Tag Manager (same container as the live site, GA4 runs inside it) and the TTR OS
 * tracker. Both load after the page has loaded (GTM a little later, see below), so they never
 * slow down the first view.
 */
export function Tracking() {
  useEffect(() => {
    // Remember the landing page and its ad codes for the forms (on every host, nothing is sent from here)
    captureAttribution();
    const production = /(^|\.)alphahardscapes\.com$/.test(window.location.hostname);
    if (!production && !ON_STAGING) return;
    const runGtm = () => {
      if (!GTM_ID) return;
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      addScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`, "gtm");
    };
    const runTtr = () => {
      // As on the live site: the script's address carries its ID, the tag carries the site key (the tracker reads data-site)
      if (TTR_SITE_KEY && TTR_SCRIPT_ID) addScript(`${TTR_OS_URL}/api/site/script/${encodeURIComponent(TTR_SCRIPT_ID)}`, "ttr-os", { "data-site": TTR_SITE_KEY });
    };
    // GA4: a tap on a phone number (once per page view, like the live site)
    let tapped = false;
    const onTap = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href^="tel:"]');
      if (!a || tapped) return;
      tapped = true;
      ga4Event("phone_call_click", { page_path: window.location.pathname });
    };
    document.addEventListener("click", onTap, true);
    const idle = (cb: () => void) => ("requestIdleCallback" in window ? window.requestIdleCallback(cb, { timeout: 3000 }) : setTimeout(cb, 1500));
    // Google Tag Manager is the heaviest script on the page (GTM, GA4 and Google Ads: ~550 KB). It loads on the
    // visitor's first scroll, tap, key or mouse move, or a few seconds after the page has loaded, whichever comes
    // first, so it never competes with the first view. Events sent before it loads wait in the dataLayer.
    // Thank-you pages load it as before (the Ads and GA4 conversions must not wait).
    const thankYou = /thank/i.test(window.location.pathname);
    let fired = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const fire = () => {
      if (fired) return;
      fired = true;
      clearTimeout(timer);
      for (const e of WAKE) window.removeEventListener(e, fire, true);
      idle(runGtm);
    };
    const start = () => {
      // The TTR OS tracker is small: it loads once the page is idle, as before
      idle(runTtr);
      if (thankYou) return fire();
      timer = setTimeout(fire, GTM_DELAY_MS);
    };
    if (!thankYou) for (const e of WAKE) window.addEventListener(e, fire, { capture: true, passive: true, once: true });
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      clearTimeout(timer);
      for (const e of WAKE) window.removeEventListener(e, fire, true);
      document.removeEventListener("click", onTap, true);
    };
  }, []);
  return null;
}
