"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Background video for the banners (the crew reel). The still image is rendered
 * underneath by the page and is what loads first; the video only starts downloading after the
 * page has finished loading, so it never delays the first paint. "Reduce motion" keeps the still.
 *
 * Until it is playing the video is also clipped away (it is invisible then anyway, at opacity 0). Its first frame
 * is then painted while clipped, so browsers keep the still image as the page's main picture (Largest Contentful
 * Paint) instead of counting the video, which only starts seconds later. Nothing on screen changes.
 */
export function HeroVideo({ src, end, position = "object-center" }: { src: string; end?: number; position?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  // Loop back before the clip's closing card
  useEffect(() => {
    const v = ref.current;
    if (!v || !end) return;
    const onTime = () => { if (v.currentTime >= end) v.currentTime = 0; };
    v.addEventListener("timeupdate", onTime);
    return () => v.removeEventListener("timeupdate", onTime);
  }, [end]);
  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (nav.connection?.saveData) return;
    const start = () => {
      v.src = src;
      v.play().catch(() => {});
    };
    const later = () => setTimeout(start, 1200);
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });
    return () => window.removeEventListener("load", later);
  }, [src]);
  return (
    <video
      ref={ref}
      className={`absolute inset-0 -z-10 h-full w-full object-cover ${position} transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0 [clip-path:inset(0_0_100%_0)]"}`}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
      onPlaying={() => {
        // Show it one frame after the first video frame is on screen (painted while still clipped)
        const show = () => requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
        const v = ref.current as (HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number }) | null;
        if (v?.requestVideoFrameCallback) v.requestVideoFrameCallback(show);
        else show();
      }}
    />
  );
}
