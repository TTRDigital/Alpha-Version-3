"use client";

import { useEffect } from "react";

/**
 * Photos marked `data-eager-after-load` start as lazy, so they never compete with the banner photo for the first view,
 * and switch to eager as soon as the page has loaded (setting loading="eager" fetches them at once). For photos that
 * must be ready before they scroll into view, e.g. inside pinned cards, where Safari does not lazy-load reliably.
 */
export function EagerAfterLoad() {
  useEffect(() => {
    const go = () => document.querySelectorAll<HTMLImageElement>("img[data-eager-after-load]").forEach((img) => { img.loading = "eager"; });
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
    return () => window.removeEventListener("load", go);
  }, []);
  return null;
}
