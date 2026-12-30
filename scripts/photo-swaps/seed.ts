/**
 * Photo swaps seed, DRAFTS ONLY (TTR-6111; Ben's decision, Dec 29). For each page in content/legacy/photo-swaps-plan.json (home and the service pages):
 * uploads the photos the page shows today (the same files; Sanity keeps one asset per file) and writes a DRAFT photoSwaps document for the page
 * (drafts.photoswaps-<page id>) with one swap per photo, each to the same picture. The live site stays as it is: only a TTR OS preview reads drafts, where the editing bar can then
 * replace any of those photos. Kia's approval of a client's change publishes the draft, which holds nothing else but these swaps.
 *
 * The same draft also gets the page's body words (lib/text-swaps.ts): one textSwap per run of words, each to the same words, so the editing bar can
 * change a paragraph, a list line or a card's words there. Never a title, heading, question, review, button, link or SEO field.
 *
 * Never touches a page that already has a draft (someone's work in progress), never a published document, never another field. The one exception:
 * a draft this seed made earlier with photos only gets its words added (setIfMissing), and nothing else in it changes.
 *
 *   npm run swaps:seed -- --dry-run              what would be written, no token needed
 *   npm run swaps:seed -- --only /,/masonry/     some pages
 *   npm run swaps:seed -- --unset /masonry/      take the swaps out of those pages' drafts again (pages that failed the check)
 *
 * Environment (never commit these): NEXT_PUBLIC_ALPHA_SANITY_PROJECT_ID, NEXT_PUBLIC_ALPHA_SANITY_DATASET, SANITY_API_TOKEN (Editor).
 */
import { createClient } from "@sanity/client";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fallbackPages } from "../../content/site.ts";
import { bodyRuns } from "../../lib/text-swaps.ts";
import { SWAP_PAGES } from "./pages.mjs";
import { PAGE_PHOTOS } from "../../lib/page-photos.ts";
import { restoreHtmlBlocks } from "../../lib/html-block.ts";

const HTML_BLOCKS: Record<string, string[]> = JSON.parse(await readFile("content/legacy/html-blocks.json", "utf8"));
type Plan = Record<string, { from: string; file: string }[]>;
const argv = process.argv.slice(2);
const DRY = argv.includes("--dry-run");
const listArg = (flag: string) => { const i = argv.indexOf(flag); return i >= 0 ? (argv[i + 1] || "").split(",").map((s) => s.trim()).filter(Boolean) : null; };
const only = listArg("--only"), unset = listArg("--unset");
const projectId = process.env.NEXT_PUBLIC_ALPHA_SANITY_PROJECT_ID?.trim() || "7ysj6im9";
const dataset = process.env.NEXT_PUBLIC_ALPHA_SANITY_DATASET?.trim() || "production";
const token = process.env.SANITY_API_TOKEN?.trim();
if (!DRY && !token) { console.error("Set SANITY_API_TOKEN (environment variable only). Use --dry-run to preview."); process.exit(1); }
const client = createClient({ projectId, dataset, token, apiVersion: "2026-11-01", useCdn: false, perspective: "raw" });

/** The swap's key: the same for the same photo on the same page, so a second run writes the same keys. */
export const swapKey = (page: string, from: string) => `sw${createHash("sha1").update(`${page}|${from}`).digest("hex").slice(0, 12)}`;
/** The page's body words as textSwaps, each to the same words (nothing on the page changes until the client edits one). */
const textSwapsFor = (page: string) => {
  const raw = fallbackPages.find((p) => p.path === page);
  // as the site shows it: the old WordPress tables, lists and buttons put back first (lib/html-block.ts), so no run inside them is seeded
  const built = raw && HTML_BLOCKS[page] ? restoreHtmlBlocks(raw, HTML_BLOCKS[page]).page : raw;
  return (built ? bodyRuns(built) : []).map((from) => ({ _key: swapKey(page, `text|${from}`).replace(/^sw/, "tx"), _type: "textSwap", from, text: from }));
};
const type = (f: string) => (f.endsWith(".png") ? "image/png" : f.endsWith(".jpg") || f.endsWith(".jpeg") ? "image/jpeg" : "image/webp");

async function main() {
  const plan: Plan = JSON.parse(await readFile("content/legacy/photo-swaps-plan.json", "utf8"));
  const pages = [...new Set([...Object.keys(plan), ...SWAP_PAGES])].filter((p) => !only || only.includes(p));
  const report: string[] = [];
  for (const page of unset ? unset : pages) {
    // one photoSwaps document per page, named after the page's own document (photoswaps-page-100), so a second run finds it
    const pub = await client.fetch<{ _id: string } | null>(`*[_type == "page" && path == $page && !(_id in path("drafts.**"))][0]{_id}`, { page });
    const id = `photoswaps-${pub?._id ?? swapKey(page, "page")}`, draftId = `drafts.${id}`;
    const have = await client.fetch<{ pub: boolean; draft: { seededAt?: string; n: number; words: boolean } | null }>(`{"pub": defined(*[_id == $id][0]._id), "draft": *[_id == $d][0]{seededAt, "n": count(swaps), "words": defined(textSwaps)}}`, { id, d: draftId });
    if (unset) {
      // only a draft this seed made: thrown away, so the page's photos stay built in and its bar changes become tickets
      if (have.draft?.seededAt && !have.pub) { if (!DRY) await client.delete(draftId); report.push(`${page}: seeded draft removed`); } else report.push(`${page}: no seeded draft only, left as it is`);
      continue;
    }
    const textSwaps = textSwapsFor(page);
    if (!have.pub && have.draft?.seededAt && !have.draft.words) {
      // this seed's own photos-only draft: its words are added, nothing else changes
      if (!DRY) await client.patch(draftId).setIfMissing({ textSwaps }).commit();
      report.push(`${page}: ${textSwaps.length} word runs ${DRY ? "would be added" : "added"} to the seeded draft ${draftId}`);
      continue;
    }
    if (have.pub || have.draft) { report.push(`${page}: photo swaps already there (${have.pub ? "live" : "a draft"}), skipped`); continue; }
    const swaps = [];
    for (const { from, file: built } of plan[page] || []) {
      const file = PAGE_PHOTOS[page]?.[from]?.src ?? built;   // a photo already replaced on this page in code (lib/page-photos.ts) seeds as that photo
      let ref = `image-dry-${createHash("md5").update(file).digest("hex").slice(0, 8)}`;
      if (!DRY) {
        const bytes = await readFile(path.join("public", file));
        ref = (await client.assets.upload("image", bytes, { filename: path.basename(file), contentType: type(file) }))._id;
      }
      swaps.push({ _key: swapKey(page, from), _type: "photoSwap", from, image: { _type: "photo", asset: { _type: "reference", _ref: ref } } });
    }
    if (!DRY) await client.transaction().createIfNotExists({ _id: draftId, _type: "photoSwaps", path: page, swaps, textSwaps, seededAt: new Date().toISOString() }).commit();
    report.push(`${page}: ${swaps.length} photo swaps and ${textSwaps.length} word runs ${DRY ? "would be written" : "written"} to ${draftId} (draft only)`);
  }
  console.log(report.join("\n"));
}
main().catch((e) => { console.error(e); process.exit(1); });
