import { isPreview } from "@/lib/preview";

/* Shown only while a TTR OS draft preview is open (TTR-566), so nobody mistakes a draft for the live page. At the top, so
 * TTR OS's "Suggest a change" bar (bottom right, ReviewBar) never covers it.
 * It takes its own room under the 80px header and scrolls away with the page, so it covers nothing: not the menu button,
 * not a link or a title. Every page already leaves its first 80px empty for the header, so the page may start 68px
 * higher than the note ends; that leaves 12px between the note and the page's first words. */
export async function PreviewBanner() {
  if (!(await isPreview())) return null;
  return (
    <div role="status" style={{ position: "relative", zIndex: 1, margin: "92px 12px -68px", display: "flex", gap: 12, alignItems: "center",
      justifyContent: "space-between", flexWrap: "wrap", padding: "10px 14px", borderRadius: 12, background: "#1f2a24", color: "#fff",
      fontSize: 14, lineHeight: 1.4, boxShadow: "0 6px 24px rgba(0,0,0,.25)" }}>
      <span><strong>Preview.</strong> This is a draft for your review. It is not on the live website yet.</span>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- an API route, not a page */}
      <a href="/api/preview/exit/" style={{ color: "#fff", textDecoration: "underline" }}>Leave preview</a>
    </div>
  );
}
