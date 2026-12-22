/**
 * Hidden pages: the one switch for taking a page off the site without deleting it (TTR-3340). Same switch as on the
 * site before this one (TTRDigital/Alpha-Hardscapes, lib/site/hidden.ts).
 *
 * Each entry is a page address and the live page its old addresses go to instead. While a page is listed here:
 *   - its address answers 404 with noindex, even if Sanity has a copy of it,
 *   - it is left out of the sitemap, llms.txt, the menus and the service schema,
 *   - links to it in page and post text are taken off (the words stay); buttons and cards that link to it are left out,
 *   - every redirect that pointed at it (redirects.ts) goes to the other page, in one hop.
 *
 * The page's content stays in content/legacy/site.data.ts and in Sanity, untouched. Delete its line here to bring it
 * back exactly as it was, with its menu item, links and redirects.
 */
import type { NavItem, Section } from "@/lib/types";

export const HIDDEN_PAGES: Readonly<Record<string, string>> = {
  // Kia, Nov 30, 2026: hidden until the client approves the packages page. Old addresses go to patios.
  "/outdoor-living-packages-connecticut/": "/walkway-patio-connecticut/",
};

const ORIGIN = /^https?:\/\/(?:www\.)?alphahardscapes\.com(?=[/?#]|$)/i;

/** The hidden page an address points at ("/x", "https://alphahardscapes.com/x/#y"), if any. */
function hiddenPath(href: string | null | undefined): string | undefined {
  const path = `${(href || "").replace(ORIGIN, "").split(/[?#]/)[0]}/`.replace(/\/+$/, "/").toLowerCase();
  return Object.hasOwn(HIDDEN_PAGES, path) ? path : undefined;
}

export const isHidden = (href: string | null | undefined): boolean => hiddenPath(href) !== undefined;

/** Where a redirect goes: the other page when its destination is hidden, otherwise unchanged. */
export function liveDestination(destination: string): string {
  const hidden = hiddenPath(destination);
  return hidden ? HIDDEN_PAGES[hidden] : destination;
}

/** A menu without the items that link to a hidden page, at any depth. */
export function withoutHiddenNav(items: NavItem[]): NavItem[] {
  return items.filter((i) => !isHidden(i.href)).map((i) => (i.children ? { ...i, children: withoutHiddenNav(i.children) } : i));
}

/** Page sections without buttons and cards that link to a hidden page, and with links to it in text taken off. */
export function withoutHiddenLinks(sections: Section[]): Section[] {
  return sections.map((s) => ({ ...s, atoms: s.atoms.filter((a) => !((a._type === "btn" || a._type === "box") && isHidden(a.href))).map(unlink) }));
}

/** Drops every href to a hidden page inside a value: on the item itself, or as a rich text link (its words stay). */
function unlink<T>(value: T): T {
  if (Array.isArray(value)) return value.map(unlink) as T;
  if (!value || typeof value !== "object") return value;
  const out: Record<string, unknown> = Object.fromEntries(Object.entries(value).map(([k, v]) => [k, unlink(v)]));
  if (typeof out.href === "string" && isHidden(out.href)) delete out.href;
  if (Array.isArray(out.markDefs) && Array.isArray(out.children)) {
    const gone = new Set((value as unknown as { markDefs: { _key: string; href?: string }[] }).markDefs.filter((m) => isHidden(m.href)).map((m) => m._key));
    if (gone.size) {
      out.markDefs = out.markDefs.filter((m: { _key: string }) => !gone.has(m._key));
      out.children = out.children.map((c: { marks?: string[] }) => (c.marks ? { ...c, marks: c.marks.filter((k) => !gone.has(k)) } : c));
    }
  }
  return out as T;
}
