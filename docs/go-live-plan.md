# Go-live plan: alphahardscapes.com → the new site (Alpha Version 3)

**Status: written, not executed.** Nothing here runs until Kia and the client approve the new site (SOP `website-approval`). It follows SOP `site-move` (v5). No DNS change, domain move or Search Console change has been made.

## Where things stand (checked 2026-12-08)

| | Now |
|---|---|
| Live site | `alphahardscapes.com` is served by **Vercel**, project `alpha-hardscapes` (WordPress/Elementor pages) |
| New site | Vercel project `alpha-version-3`, production branch `main`, at alpha-version-3.vercel.app |
| DNS | Nameservers at **SiteGround** (`ns1/ns2.siteground.net`). Root `A` → `216.150.1.1` (Vercel). `www` `CNAME` → `f743c9e5a2023dec.vercel-dns-016.com` (Vercel). Mail: `MX` 10/20/30 `mx*.antispam.mailspamprotection.com` (SiteGround). **The mail records are never touched.** |
| Env vars on `alpha-version-3` | **None set yet.** Needed before launch: see step 2 |

The site record already points at Vercel, so go-live is a **domain move inside Vercel** (from project `alpha-hardscapes` to `alpha-version-3`). It's not a DNS change, unless Vercel asks for new records (step 6).

## 1. Before anything changes (on the live site)

- [ ] Run the site-move check, **step before**, on the live site (TTR OS MCP `site_move_check`). It saves every address that matters with its title, H1 and schema: the sitemap, Search Console pages with clicks or impressions in the **last 16 months**, and our crawl.
- [ ] Export from Search Console (16 months, Pages report) and keep the list with the task.
- [ ] Note the live site's GA4 property, GTM container (`GTM-PNTJLP8M`), call tracking numbers (main `(475) 227-6896`; the season-end ad page shows `(472) 203-3284`) and the TTR OS site key's site.
- [ ] Send a test email to and from the alphahardscapes.com mailbox, and note that it arrives.

## 2. On the new site's Vercel preview (alpha-version-3)

**Environment variables** (Vercel → alpha-version-3 → Settings → Environment Variables; Peter adds the secrets):
- [ ] `NEXT_PUBLIC_SITE_URL=https://alphahardscapes.com`
- [ ] `GHL_WEBHOOK_URL`: Alpha's GoHighLevel inbound webhook (secret; never in code or chat)
- [ ] `GHL_SEASON_WEBHOOK_URL`: the season-end page's webhook
- [ ] `NEXT_PUBLIC_TTR_SITE_KEY`: from TTR (also used for the TTR OS lead copy)
- [ ] reCAPTCHA **v3** keys if wanted (`NEXT_PUBLIC_RECAPTCHA_SITE_KEY`, `RECAPTCHA_SECRET_KEY`)
- [ ] Sanity: `NEXT_PUBLIC_ALPHA_SANITY_PROJECT_ID`, `NEXT_PUBLIC_ALPHA_SANITY_DATASET`, `SANITY_REVALIDATE_SECRET` (project in **TTR's** Sanity organization)

**Checks:**
- [ ] **301 map, 0 404s.** Every address from step 1 must answer 200 on the new site at the same URL, or 301 in one hop to a live page. The new site keeps every live URL (trailing slash included) and carries the live site's 711 redirects (`content/redirects.json`, `redirects.ts`, tested by `npm test`). Run site-move check **step after** with the preview address. Fix every line it lists, and run it again until it's clean. Add any new redirect to `content/redirects.json`.
- [ ] **Sitemap** at `/sitemap_index.xml` (`/sitemap.xml` redirects there): it lists only 200 pages, with no noindex pages.
- [ ] **Robots and noindex:** staging sends `X-Robots-Tag: noindex, nofollow` on every host except alphahardscapes.com (`next.config.ts`). On the real domain only the thank-you and ad pages are noindex. `robots.txt` allows everything else and names the sitemap.
- [ ] **Canonical** on every page = `https://alphahardscapes.com` + the page's own path.
- [ ] **Schema:** HomeAndConstructionBusiness, FAQPage, BreadcrumbList and BlogPosting valid in the Rich Results test, on the home page, one service page, one town page and one blog post. No street address, hours or rating stars (as on the live site; tested).
- [ ] **Tags:** GTM `GTM-PNTJLP8M` (GA4 inside it) and the TTR OS tracker load only on alphahardscapes.com. To check them on staging, set `NEXT_PUBLIC_TRACKING_ON_STAGING=1` for one preview, check GA4 DebugView and TTR OS, then remove it.
- [ ] **Call tracking number:** the numbers in the header, the mobile bar, the banners and the schema match what's on the live site and in Google Business Profile (SOP `nap-match`).
- [ ] **Forms:** one live test per form, as approved (name "TTR TEST - delete", TTR's own email and phone, "TEST" in the message). Check: GoHighLevel answer 200, the lead in GoHighLevel (Peter or Subhan confirms), and the TTR OS lead with the test mark. Afterwards, list for Subhan the test contacts and any opportunities or tasks they created in GoHighLevel. Details: `docs/forms/README.md`.
- [ ] **Page scores 90+** (PageSpeed mobile and desktop) on the home page, /masonry/, /walkway-patio-connecticut/, /retaining-walls-connecticut/, one town page and /contact/.
- [ ] **Sanity Studio** opens on the preview at `/studio`. Add the live domain (with and without www) to the Sanity project's CORS origins with credentials. The SOP names `/cms/` for the Studio; this site's Studio is at `/studio`, so decide whether `/cms/` should redirect there.
- [ ] **TTR edit bar** (SOP `site-move`, Dec 8): `<script src="https://portal.ttrdigitalmarketing.com/api/site/edit/bar" async></script>` is on every page. Not added yet: add it before launch.
- [ ] **Reference page** for the design gate is set (`POST /api/v1/site-reviews/reference`, SOP `site-move`).
- [ ] Kia and the client approve the new site (SOP `website-approval`).

## 3. Launch (Peter, at a quiet time)

1. Vercel → project **alpha-hardscapes** → Settings → Domains: note the exact setup (`alphahardscapes.com`, and `www.alphahardscapes.com` redirecting to it). Then **remove** both domains from this project.
2. Vercel → project **alpha-version-3** → Settings → Domains: **add** `alphahardscapes.com` (production, branch `main`), and `www.alphahardscapes.com` redirecting (308) to `alphahardscapes.com`.
3. **DNS (SiteGround, only if Vercel asks):** Vercel normally takes the domain with the records that are already there (root `A 216.150.1.1`, `www CNAME …vercel-dns-016.com`). If it shows "Invalid configuration" or asks to verify, change **only** what it names:
   - root `A` record → the IP Vercel shows (currently `216.150.1.1`; also accepted `76.76.21.21`),
   - `www` `CNAME` → the value Vercel shows,
   - a `TXT _vercel` verification record if it asks for one.
   **Never change the MX, SPF/DKIM/DMARC TXT or any mail record.**
4. Wait for the certificate (Vercel → Domains shows "Valid").
5. Send a test email to and from the mailbox again.

## 4. After launch

- [ ] Run site-move check **step after** on the live domain (noindex is only checked for real on the live domain), then **step live**.
- [ ] Spot checks: home page, 5 service pages, 3 town pages, 3 old URLs that redirect, `/sitemap_index.xml`, `/robots.txt`, a thank-you page (noindex), `/studio`.
- [ ] Search Console: Leo proposes resubmitting `https://alphahardscapes.com/sitemap_index.xml` (Kia approves in Approvals). Run URL inspection on the home page and two service pages.
- [ ] GA4 Realtime shows visits; GTM tags fire; the TTR OS tracker shows page views.
- [ ] One real form check by Kia or TTR (test lead, as in step 2).
- [ ] TTR OS watches Search Console clicks daily for 4 weeks. Clicks down 20% or more against the 4 weeks before opens a task for Leo, with Kia on it.
- [ ] Keep the `alpha-hardscapes` Vercel project untouched for at least 2 weeks; the rollback needs it.

## Rollback (about 5 minutes, no DNS change)

If something important breaks (forms don't arrive, pages 404, tracking missing):
1. Vercel → **alpha-version-3** → Domains: remove `alphahardscapes.com` and `www`.
2. Vercel → **alpha-hardscapes** → Domains: add them back exactly as noted in launch step 1. The live site is back as it was.
3. If DNS was changed in launch step 3, set the root `A` and `www CNAME` back to the values in the table above (they're already Vercel's, so usually nothing to undo). Mail records were never touched.
4. Tell Ben and Kia on the task, and fix on the preview before trying again.

A smaller problem on the new site (one page, one form) is fixed by rolling back the **deployment** instead: Vercel → alpha-version-3 → Deployments → the last good one → Promote to Production.
