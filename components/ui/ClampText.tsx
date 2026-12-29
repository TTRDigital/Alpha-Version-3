"use client";

import { useLayoutEffect, useRef, useState } from "react";

/** Shows the first few lines with a "Read more" button when the text is longer. All of the text stays on the page. */
export function ClampText({ children, lines = 4, className = "", dark = false }: { children: React.ReactNode; lines?: number; className?: string; dark?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  // Line clamping only works on one run of text: with several blocks inside (a heading, a list, paragraphs) the browser draws the later ones on top
  // of each other. Then the box is cut at the same number of lines by height instead (TTR-6111).
  const [cap, setCap] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let inner: Element = el;
    while (inner.children.length === 1 && inner.children[0].tagName === "DIV") inner = inner.children[0];   // past the text's own wrapper
    const blocks = [...inner.children].some((c) => /^(UL|OL|TABLE|H[1-6])$/.test(c.tagName));   // paragraphs alone clamp fine
    const lh = parseFloat(getComputedStyle(inner.querySelector("p, li") ?? inner).lineHeight) || 28;
    const h = Math.round(lh * lines);
    if (blocks) setCap(h);
    setLong(el.scrollHeight > (blocks ? h : el.clientHeight) + 2);
  }, [lines]);
  const closed = cap ? { maxHeight: cap, overflow: "hidden" } : { display: "-webkit-box", WebkitLineClamp: lines, WebkitBoxOrient: "vertical" as const, overflow: "hidden" };
  return (
    <div className={className} data-open={open ? "true" : undefined}>
      <div ref={ref} style={open ? undefined : closed}>{children}</div>
      {(long || open) && (
        <button type="button" onClick={() => setOpen((o) => !o)} className={`mt-1 inline-flex min-h-[40px] items-center font-sans text-[12px] font-semibold uppercase tracking-[0.16em] underline underline-offset-4 ${dark ? "text-lime-light" : "text-lime-ink"}`} aria-expanded={open}>
          {open ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}
