import { NextResponse, type NextRequest } from "next/server";

/**
 * TTR-3814: Vercel's production aliases of this project (alpha-version-3.vercel.app, alpha-version-3-ttr15.vercel.app)
 * serve the live site, so every request there gets a 301 to the same address on the real domain, path and query kept
 * exactly, with X-Robots-Tag: noindex. Branch previews (alpha-version-3-git-<branch>-ttr15.vercel.app) and per-deploy
 * URLs are not matched: they keep working for staging, with noindex (next.config.ts headers). The matcher only runs
 * this for the alias hosts, so it costs nothing on alphahardscapes.com.
 */
export function proxy(req: NextRequest) {
  const { pathname, search } = new URL(req.url);
  return new NextResponse(null, {
    status: 301,
    headers: { Location: `https://alphahardscapes.com${pathname}${search}`, "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "public, max-age=3600" },
  });
}

export const config = {
  matcher: [{ source: "/:path*", has: [{ type: "host", value: "alpha-version-3(-ttr15)?\\.vercel\\.app" }] }],
};
