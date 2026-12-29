import { isPreview } from "@/lib/preview";

/* Shown only while a TTR OS draft preview is open (TTR-566), so nobody mistakes a draft for the live page. A slim strip at the very top: the page
 * and its fixed header move down by the strip's height while it shows, so it never covers the logo or the menu. At the top, so TTR OS's bars at
 * the bottom (ReviewBar, the editing bar) never meet it. Preview only: live pages render none of this. */
const H = 32;
export async function PreviewBanner() {
  if (!(await isPreview())) return null;
  return (
    <>
      <style>{`body{padding-top:${H}px}header.fixed.top-0{top:${H}px}#mobile-menu{top:${H}px}`}</style>
      <div role="status" style={{ position: "fixed", left: 0, right: 0, top: 0, height: H, zIndex: 1000, display: "flex", gap: 12, alignItems: "center",
        justifyContent: "center", padding: "0 12px", background: "#1f2a24", color: "#fff", fontSize: 13, lineHeight: 1, whiteSpace: "nowrap" }}>
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 }}><strong>Preview.</strong> This is a draft for your review. It is not on the live website yet.</span>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- an API route, not a page */}
        <a href="/api/preview/exit/" style={{ color: "#fff", textDecoration: "underline", flexShrink: 0 }}>Leave preview</a>
      </div>
    </>
  );
}
