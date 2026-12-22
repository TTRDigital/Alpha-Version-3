import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

const origins = JSON.parse(readFileSync(new URL("../content/legacy/sanity-photo-origins.json", import.meta.url), "utf8")) as Record<string, string>;
const overrides = JSON.parse(readFileSync(new URL("../content/legacy/v2-photo-overrides.json", import.meta.url), "utf8")) as { cropped: Record<string, { src: string }> };
const sha = (src: string) => createHash("sha1").update(readFileSync(new URL(`../public${src}`, import.meta.url))).digest("hex");

/** lib/photos.ts photoKey: a built-in photo moved into Sanity keeps its address for labels and no-repeat checks. */
test("every photo origin is a built-in photo with that exact file", () => {
  const trimmed = new Map(Object.entries(overrides.cropped).map(([orig, c]) => [c.src, orig]));
  for (const [key, src] of Object.entries(origins)) {
    assert.match(key, /^[0-9a-f]{40}(\|.+)?$/);
    const hash = key.slice(0, 40);
    assert.ok(existsSync(new URL(`../public${src}`, import.meta.url)), `missing ${src}`);
    const copy = [...trimmed].find(([, orig]) => orig === src)?.[0];
    assert.ok(sha(src) === hash || (copy && sha(copy) === hash), `${src} changed: run node scripts/photo-origins.mjs`);
  }
});

test("a trimmed copy points at its original's address", () => {
  for (const [orig, c] of Object.entries(overrides.cropped)) assert.equal(origins[sha(c.src)], orig);
});

test("the same photo under two names is told apart by its alt text", () => {
  const alts = JSON.parse(readFileSync(new URL("../content/legacy/alt-text.json", import.meta.url), "utf8")) as Record<string, string>;
  for (const src of ["/images/site/2026-07-patio-1804.webp", "/images/site/2026-07-fire-pit-1804.webp", "/images/site/2026-07-pool-9420.webp", "/images/site/2026-07-fence-9420.webp"])
    assert.equal(origins[`${sha(src)}|${alts[src]}`], src);
});
