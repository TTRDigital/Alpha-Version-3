"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Alpha's own project footage. Plays muted and looped while it is on screen (it only starts
 * downloading when it comes near the screen) and pauses when scrolled away. A tap on the video
 * pauses or resumes it. With "reduce motion" it waits for that tap.
 * Clips that have a sound track (`sound`) get a sound on/off button; they never play with sound
 * until that button is tapped.
 */
export function ReelVideo({ src, poster, className = "", title = "Alpha Hardscapes crew at work", end, sound = false }: { src: string; poster?: string; className?: string; title?: string; end?: number; sound?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [unmuted, setUnmuted] = useState(false);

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
  // Sound only after a tap on the button: the tap unmutes and plays, the next tap mutes again
  const toggleSound = () => {
    const v = ref.current;
    if (!v) return;
    if (!v.src) { v.src = src; v.load(); }
    const on = v.muted;
    v.muted = !on;
    setUnmuted(on);
    if (on && v.paused) { setUserPaused(false); v.play().catch(() => {}); }
  };
  return (
    <figure className={`media relative ${className}`}>
      {/* Plays by itself, muted; a tap on the video pauses or resumes it */}
      <video ref={ref} className="h-full w-full cursor-pointer object-cover" muted loop playsInline preload="none" poster={poster} aria-label={title} onClick={toggle} />
      {sound && (
        <button
          type="button"
          onClick={toggleSound}
          aria-label={unmuted ? "Turn sound off" : "Turn sound on"}
          aria-pressed={unmuted}
          className="absolute bottom-3 right-3 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition-colors hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime focus-visible:ring-offset-2 focus-visible:ring-offset-black"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M11 5 6 9H3v6h3l5 4V5z" fill="currentColor" />
            {unmuted ? (
              <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
            ) : (
              <path d="m16 9 6 6M22 9l-6 6" />
            )}
          </svg>
        </button>
      )}
    </figure>
  );
}
