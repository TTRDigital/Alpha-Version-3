"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Alpha's own crew reel. Plays muted and looped while it is on screen (it only starts
 * downloading when it comes near the screen) and pauses when scrolled away. No buttons:
 * a tap on the video pauses or resumes it. With "reduce motion" it waits for that tap.
 */
export function ReelVideo({ src, poster, className = "", title = "Alpha Hardscapes crew at work", end }: { src: string; poster?: string; className?: string; title?: string; end?: number }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [userPaused, setUserPaused] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (!v.src) { v.src = src; v.load(); }
          if (!reduce && !userPaused) v.play().catch(() => {});
        } else if (!v.paused) v.pause();
      },
      { rootMargin: "200px 0px", threshold: 0.15 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [src, userPaused]);

  // Loop the footage only (the clip ends on a logo card, which is not shown)
  useEffect(() => {
    const v = ref.current;
    if (!v || !end) return;
    let id = 0;
    const tick = () => { if (v.currentTime >= end) v.currentTime = 0; id = requestAnimationFrame(tick); };
    const on = () => { cancelAnimationFrame(id); id = requestAnimationFrame(tick); };
    const off = () => cancelAnimationFrame(id);
    v.addEventListener("play", on);
    v.addEventListener("pause", off);
    return () => { off(); v.removeEventListener("play", on); v.removeEventListener("pause", off); };
  }, [end]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (!v.src) { v.src = src; v.load(); }
    if (v.paused) { setUserPaused(false); v.play().catch(() => {}); } else { setUserPaused(true); v.pause(); }
  };
  return (
    <figure className={`media relative ${className}`}>
      {/* No buttons: it plays by itself, muted; a tap pauses or resumes it */}
      <video ref={ref} className="h-full w-full cursor-pointer object-cover" muted loop playsInline preload="none" poster={poster} aria-label={title} onClick={toggle} />
    </figure>
  );
}
