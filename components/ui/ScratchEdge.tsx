"use client";
import { useEffect, useRef } from "react";

const CLEAR = new Set(["", "transparent", "rgba(0, 0, 0, 0)"]);

/** The background colour of the first painted layer at the top of the section after `el`'s parent. */
function nextBackground(el: HTMLElement): string | null {
  let node: Element | null = el.parentElement?.nextElementSibling ?? null;
  for (let depth = 0; node && depth < 6; depth++) {
    const bg = getComputedStyle(node).backgroundColor;
    if (!CLEAR.has(bg)) return bg;
    node = node.firstElementChild;
  }
  return null;
}

/**
 * The live site's scratchy paper edge along the bottom of a banner. The artwork is a mask, so the
 * edge takes any colour (`bg-paper`, `bg-[#ffffff]`). Once on screen it copies the colour of the
 * section under the banner, so a dark section gets a dark edge and a light one a light edge.
 */
export function ScratchEdge({ className = "bg-paper" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const bg = nextBackground(el);
    if (bg) el.style.backgroundColor = bg;
  }, []);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 bottom-[-1px] z-10 h-[88px] sm:h-[130px] lg:h-[190px] ${className}`}
      style={{ maskImage: "url(/images/site/torn-edge-white.webp)", maskSize: "cover", maskPosition: "top", maskRepeat: "no-repeat", WebkitMaskImage: "url(/images/site/torn-edge-white.webp)", WebkitMaskSize: "cover", WebkitMaskPosition: "top", WebkitMaskRepeat: "no-repeat" }}
    />
  );
}
