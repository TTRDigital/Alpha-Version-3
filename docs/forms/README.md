# Website forms: where each one goes

Every quote form on the new site sends its lead **from the server**, never from the browser, to:

1. **Alpha's GoHighLevel inbound webhook**, from the Vercel variable `GHL_WEBHOOK_URL` only. The address is not in the code, the docs or the repository. Without it, no lead reaches GoHighLevel.
2. **TTR OS**, as the lead copy: `POST {NEXT_PUBLIC_TTR_OS_URL}/api/site/form`, form-encoded, with the site key `NEXT_PUBLIC_TTR_SITE_KEY`. It uses the same endpoint and fields the TTR OS tracker sends on the live site. The site's forms carry `data-ttr-skip`, so the tracker (which still loads on alphahardscapes.com for page views and calls) doesn't send a second copy.
3. Optionally, an email through Resend (`RESEND_API_KEY` and `LEAD_EMAIL_TO`).

A lead counts as delivered when at least one of these accepts it. If none is set, the visitor sees "Something went wrong. Please call us at (475) 227-6896" and nothing is sent.

**Spam guard:** a hidden honeypot field and a minimum fill time of 2.5 s; the season-end ad page also takes at most 4 sends in 10 minutes from one address. Nothing is sent for any of them. A filled honeypot, or an ad page form that nobody touched, gets a normal answer, as a bot should. The rest could well be a person, so the page asks them to call; after a fast fill, a second press goes through once the 2.5 s are over. Details that the browser put in (autofill, or kept when the visitor came back to the ad page) take a person a tap or two, so those count from the opening of the page. A try with a mistake in it doesn't count toward the 4. `npm test` checks the ad page's server side, `npm run check:form-guard` the forms in a real browser. reCAPTCHA v3 runs when `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` and `RECAPTCHA_SECRET_KEY` are set. The live site shows a reCAPTCHA field on its Elementor forms; v3 needs its own keys (TTR or Peter).

**A press on Send before the page is ready:** on the quote forms it is kept and sent once the scripts are there, and nothing typed before that is lost (`lib/early-send.ts`). The season-end ad page does the same with a few lines before its form, until the script at the end of the page has arrived. Both ask the visitor to call if that takes 15 s, or if JavaScript is off. An error, or the ad page's thank-you, is scrolled into view, since on a phone it could be off the screen.

**Ad codes:** on the first page of a visit, the site saves the landing address, the referrer, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `gclid` (and `gbraid`/`wbraid`), `fbclid` and `msclkid` for the browser session (`lib/attribution.ts`). Every form sends them with the lead.

**Test leads:** a lead whose name starts with `TTR TEST` is tagged `ttr-test` in GoHighLevel (and has `"test": true`). In TTR OS its message starts with `TEST` and it carries `f_test=1`.

## The forms

The 15 forms come from the live site's settings. On the new site each one asks the same seven things: Name, Phone, Email, Project Address (these four required), Estimated Budget, Describe your project, and the **optional** SMS consent box (unticked by default; Ben, Dec 8: consent to texts can never be a condition of a quote request). Its answer goes to GoHighLevel as `sms_consent` ("yes" or "no"), so Alpha only texts people who ticked it. The field IDs are kept from the live forms. Each form keeps its own name and thank-you page.

| Form | Opened from | Thank-you page | Route |
|---|---|---|---|
| Book a Quote Form | header "Free Quote" and mobile bar, on every page | /thank-you-book-your-quote/ | `/api/lead` |
| Homepage Form | home banner "Free Quote" | /thank-you/ | `/api/lead` |
| Quote Form (popup) | buttons on /, /locations/, /seasonal-clean-up/leaf-removal/ and others | /thank-you/ | `/api/lead` |
| Repairs & Maintenance Form | town and county pages (17) | /thank-you-repairs-maintenance/ | `/api/lead` |
| Walkway Patio Form | /walkway-patio-connecticut/, /pool-builders-south-connecticut/, /deck-builders-connecticut/ | /thank-you-walkway-patio/ | `/api/lead` |
| Landscaping Form | /landscaping/, /outdoor-living-packages-connecticut/ | /thank-you-landscaping/ | `/api/lead` |
| Pavers Form | /masonry/ | /thank-you-pavers/ | `/api/lead` |
| Retaining Walls Form | /retaining-walls-connecticut/ | /thank-you-retaining-walls/ | `/api/lead` |
| Retaining Walls Stone Form | /stone/, /masonry/retaining-walls/stone-3/ | /thank-you-retaining-walls-stone/ | `/api/lead` |
| Retaining Wall Block Form | /wall-block/, /masonry/retaining-walls/wall-block-2/ | /thank-you-retaining-wall-block/ | `/api/lead` |
| Seasonal Clean Up Form | /seasonal-clean-up/ | /thank-you-seasonal-clean-up/ | `/api/lead` |
| Leaf Removal Form | /seasonal-clean-up/leaf-removal/ | /thank-you-leaf-removal/ | `/api/lead` |
| Snow Removal Form | /seasonal-clean-up/snow-removal/ | /thank-you-snow-removal/ | `/api/lead` |
| New Form (landing page) | /landing-page/ (inline) | /thank-you-lp/ | `/api/lead` |
| New Form (opt-in) | /optin/ (inline) | /optin-thank-you/ | `/api/lead` |
| Season-end ad page form | /patios-walkways/ (static page) | same page | `/api/season-lead`: its own webhook `GHL_SEASON_WEBHOOK_URL` and TTR OS. UTM and gclid are read from the page address |
| GoHighLevel embeds | /1000-off/, /1000-off-copy/, /20pct-off/, /20-off-patios-walkways/, /masonry/walkway-patio-masonry-optin/ | GoHighLevel's own | GoHighLevel's own form, sent by GoHighLevel directly. Not wired by the site |

## What GoHighLevel receives (JSON)

```json
{
  "source": "Website form",
  "form": "Book a Quote Form",
  "tags": ["website-lead", "ttr-test"],
  "test": true,
  "submitted_at": "2026-12-08T17:30:20.939Z",
  "name": "TTR TEST - delete", "first_name": "TTR", "last_name": "TEST - delete",
  "email": "ttr-test@example.com",
  "phone": "+15550100199", "phone_raw": "(555) 010-0199",
  "address": "1 Test St, Avon, CT 06001", "postal_code": "",
  "service_needed": "", "budget": "Less than $5,000", "sms_consent": "yes", "message": "TEST - please delete",
  "page_url": "https://alphahardscapes.com/thinstone-connecticut/",
  "landing_url": "https://alphahardscapes.com/?utm_source=google&gclid=TEST-GCLID",
  "referrer": "",
  "utm_source": "google", "utm_medium": "", "utm_campaign": "", "utm_term": "", "utm_content": "",
  "gclid": "TEST-GCLID", "fbclid": "", "msclkid": "",
  "fields": { "Name": "TTR TEST - delete", "Phone": "(555) 010-0199", "Email": "ttr-test@example.com",
              "Project Address": "1 Test St, Avon, CT 06001", "Estimated Budget": "Less than $5,000",
              "Describe your project": "TEST - please delete", "field_cbc4188": "on" }
}
```

A real lead looks the same, without `ttr-test` in `tags` and with `"test": false`. `fields` holds every answer under the live form's labels; the unlabelled SMS consent tick keeps its field ID, as on the live site. The season-end page sends `{ fullName, email, phone, projectAddress, source, page_url, utm_*, gclid }`.

## What TTR OS receives (form-encoded)

`k` (site key), `p` (page path), `r` (referrer of the visit), `u` (landing address, carrying the UTM codes and gclid), `f_name`, `f_phone`, `f_email`, `f_address`, `f_form`, `f_sms_consent` (yes/no), `f_message` (form name and the other answers; starts with `TEST |` for a test lead), and `f_test=1` for a test lead.

## Tests

- Unit tests: `tests/lead.test.ts` (`npm test`). They check the mapping, the test tagging, the attribution cleaning, and that no webhook address is in the code.
- End to end: `scripts/forms-test/run.mjs` against a local build, with `scripts/forms-test/mock-catcher.mjs` standing in for GoHighLevel and TTR OS (nothing goes to Alpha's real GoHighLevel). The steps are at the top of the script. Result of 2026-12-08: [`form-test-results.json`](form-test-results.json), all pass:
  - all 15 forms through the API, each with the SMS consent box ticked and unticked (`sms_consent` yes/no): HTTP 200, the right thank-you page, exactly 1 GoHighLevel and 1 TTR OS request, contact fields, UTM, gclid, test tag;
  - both spam guards send nothing;
  - four forms in a real browser (home banner popup, header Free Quote popup, /landing-page/, and the header popup with consent unticked), landing first with ad codes;
  - the season-end page.

## How the live site does it (seen from outside)

The live alphahardscapes.com is served by Vercel (project `alpha-hardscapes`) with the WordPress/Elementor pages. Elementor's form script posts each form to `/wp-admin/admin-ajax.php`, and that host forwards it server-side to GoHighLevel. The TTR OS copy comes from the TTR OS tracker in the browser, which catches every form submit and posts `f_<field>` to `/api/site/form`. That project's code isn't in this repository.
