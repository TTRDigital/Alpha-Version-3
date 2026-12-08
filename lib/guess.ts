/**
 * WordPress sent an unknown address to the page whose slug matched its last part (e.g. /masonry/deck-builders/ →
 * /deck-builders-connecticut/). This does the same for old nested or shortened addresses that have no explicit
 * redirect: the last part of the path, with or without "-connecticut", matched against the last part of every
 * live page. Only an unambiguous match is used; anything else stays a 404.
 */
const last = (p: string) => p.split("/").filter(Boolean).pop() || "";
const variants = (slug: string) => {
  const base = slug.replace(/-(connecticut|ct)$/, "");
  return [slug, base, `${base}-connecticut`, `${base}-ct`];
};

export function guessPath(path: string, livePaths: string[]): string | undefined {
  const parts = path.split("/").filter(Boolean);
  if (!parts.length) return undefined;
  const norm = `/${parts.join("/")}/`.toLowerCase();
  const want = new Set(variants(parts[parts.length - 1].toLowerCase()));
  const hits = livePaths.filter((p) => p !== norm && p !== "/" && want.has(last(p)));
  if (hits.length === 1) return hits[0];
  // several: prefer the one top-level page (/stone/ over a nested one)
  const top = hits.filter((p) => p.split("/").filter(Boolean).length === 1);
  return top.length === 1 ? top[0] : undefined;
}
