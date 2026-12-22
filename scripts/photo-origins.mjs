/*
 * Writes content/legacy/sanity-photo-origins.json: the SHA-1 of every built-in photo file -> its address on this site.
 * Sanity names an uploaded image by the SHA-1 of its file (image-<sha1>-<w>x<h>-<ext>), so a built-in photo moved into
 * Sanity can still be matched to the address its labels and chosen-by-eye entries use (lib/photos.ts photoKey).
 * A trimmed copy (v2-photo-overrides.json "cropped") points at the original's address: the trimmed copy is the one uploaded.
 * Run: node scripts/photo-origins.mjs
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const pub = join(root, "public");
const files = [];
const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (/\.(webp|jpe?g|png|avif)$/i.test(n)) files.push(p); } };
walk(join(pub, "images"));
const sha = (p) => createHash("sha1").update(readFileSync(p)).digest("hex");
const out = {};
for (const f of files.sort()) out[sha(f)] ??= `/${relative(pub, f).split("\\").join("/")}`;
// Two files with the same bytes (the same photo under two names, e.g. shown under two gallery tabs) share one Sanity image:
// each name is also kept under "<sha1>|<alt text>", so the copy is told apart by its alt text (content/legacy/alt-text.json).
const alts = JSON.parse(readFileSync(join(root, "content/legacy/alt-text.json"), "utf8"));
const groups = {};
for (const f of files) { const src = `/${relative(pub, f).split("\\").join("/")}`; (groups[sha(f)] ||= []).push(src); }
for (const [h, srcs] of Object.entries(groups)) if (srcs.length > 1) for (const src of srcs) if (alts[src]) out[`${h}|${alts[src]}`] = src;
const ov = JSON.parse(readFileSync(join(root, "content/legacy/v2-photo-overrides.json"), "utf8"));
for (const [orig, copy] of Object.entries(ov.cropped || {})) out[sha(join(pub, copy.src))] = orig;
writeFileSync(join(root, "content/legacy/sanity-photo-origins.json"), `${JSON.stringify(out, null, 1)}\n`);
console.log(`${Object.keys(out).length} photos`);
