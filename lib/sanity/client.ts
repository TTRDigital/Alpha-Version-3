import "server-only";
import { createClient, type QueryParams } from "next-sanity";
import { apiVersion, dataset, projectId, sanityConfigured } from "@/sanity/env";
import { isPreview } from "@/lib/preview";

/** Cache tag every CMS read carries; the publish webhook revalidates it. */
export const CONTENT_TAG = "content";
/** Time-based safety net (seconds) in case a webhook is ever missed. */
export const CONTENT_REVALIDATE = 3600;

const token = process.env.SANITY_READ_TOKEN?.trim() || undefined;

export const client = sanityConfigured
  ? createClient({
      projectId,
      dataset,
      apiVersion,
      useCdn: !token,
      token,
      perspective: "published",
      stega: false,
    })
  : null;

/** Reads drafts too, for a TTR OS draft preview only (lib/preview.ts). Needs the Viewer token. Never cached. */
const previewClient =
  sanityConfigured && token
    ? createClient({ projectId, dataset, apiVersion, useCdn: false, token, perspective: "drafts", stega: false })
    : null;

/** Hard limit on how long a page build waits for Sanity before using the built-in copy. */
const TIMEOUT_MS = 8000;

/**
 * Runs a GROQ query. Returns `undefined` when Sanity is not configured or cannot be
 * reached, so callers can fall back to the built-in content. Never throws.
 */
export async function sanityFetch<T>(query: string, params: QueryParams = {}): Promise<T | undefined> {
  if (!client) return undefined;
  try {
    // A signed TTR OS preview link turns on draft mode: read the drafts, fresh. Everyone else gets published content.
    const draft = previewClient && (await isPreview());
    const result = draft
      ? await previewClient.fetch<T>(query, params, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) })
      : await client.fetch<T>(query, params, {
          next: { revalidate: CONTENT_REVALIDATE, tags: [CONTENT_TAG] },
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
    return result ?? undefined;
  } catch (err) {
    console.warn(`[sanity] query failed, using built-in content: ${(err as Error).message}`);
    return undefined;
  }
}
