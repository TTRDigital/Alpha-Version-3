// Lead form of the season-end ad page (/patios-walkways/, a static page in public/). Sends each request to the
// GoHighLevel inbound webhook (GHL_SEASON_WEBHOOK_URL, set in the hosting settings) and to TTR OS (NEXT_PUBLIC_TTR_SITE_KEY,
// from TTR), so a lead is never lost to one side being down. Only a 2xx answer counts as delivered.
// Read by name at run time (a NEXT_PUBLIC_ value would otherwise be fixed at build time)
const env = (k: string) => process.env[k]?.trim() || "";
/** https only; plain http only for a local test catcher */
const okUrl = (u: string) => /^https:\/\//.test(u) || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(u);
const ORIGIN = "https://alphahardscapes.com";
/**
 * A destination counts as delivered only on a 2xx answer (a 403, 404 or 422 from TTR OS used to count as sent, so the
 * lead silently went missing there). Anything else is logged with the destination and status, never the visitor's data.
 */
async function sent(dest: string, req: Promise<Response>): Promise<boolean> {
  try {
    const r = await req;
    if (r.status >= 200 && r.status < 300) return true;
    console.error(`[season-lead] ${dest} answered ${r.status}: lead NOT delivered there`);
    return false;
  } catch (err) {
    console.error(`[season-lead] ${dest} unreachable (${(err as Error)?.name || "error"}): lead NOT delivered there`);
    return false;
  }
}
const clean = (v: FormDataEntryValue | null, n: number) => String(v ?? "").replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, n);

/**
 * Spam guard (Kia, Dec 18; TTR-4668): nothing is sent for a filled hidden field, a form nobody touched, a fill under 2.5 s, or a
 * 5th send in 10 minutes from one address. The first two get a normal answer, as a bot should; the others could well be a person, so
 * the page asks them to call, and after a fast fill a second press goes through once the 2.5 s are over. What a person typed is never a reason to drop
 * them: seller words also match real names and streets (Seo-yeon Park, Loan Nguyen, 9 Casino Rd), so pitches are left to TTR OS's own screen.
 */
const MIN_MS = 2500, MAX_SENDS = 4, WINDOW_MS = 600_000;
const hits = new Map<string, number[]>();
function tooMany(ip: string): boolean {
  const now = Date.now(), recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now); hits.set(ip, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  return recent.length > MAX_SENDS;
}
/** A name nobody has: only digits, or a link or HTML in it. Answered as an error, so the page asks the visitor to call (never a quiet "ok"). */
const notAName = (name: string) => name.length < 2 || /^\d+$/.test(name) || /https?:|www\.|[<>]/i.test(name);

export async function POST(req: Request) {
  let form: FormData;
  try { form = await req.formData(); } catch { return Response.json({ ok: false, error: "Bad request." }, { status: 400 }); }
  if (clean(form.get("website"), 50)) return Response.json({ ok: true }); // honeypot: a person never fills this
  const ms = Number(clean(form.get("ttr_ms"), 12)), ipGuard = (req.headers.get("x-real-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0] || "unknown").trim();
  if (!Number.isFinite(ms) || ms <= 0) return Response.json({ ok: true }); // no fill time: sent without the page, or by a script that never touched the form
  if (ms < MIN_MS) return Response.json({ ok: false, error: "Please send that again." }, { status: 400 });
  const name = clean(form.get("fullName"), 120), email = clean(form.get("email"), 160), phone = clean(form.get("phone"), 40), address = clean(form.get("projectAddress"), 240);
  const source = clean(form.get("source"), 80) || "Google Ads - Season End 2026";
  const digits = phone.replace(/\D/g, "");
  if (notAName(name) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || digits.length < 10) return Response.json({ ok: false, error: "Please check your name, email and phone." }, { status: 400 });
  // Counted only now: a try with a mistake in it doesn't use up the limit
  if (tooMany(ipGuard)) return Response.json({ ok: false, error: "Please call (472) 203-3284." }, { status: 429 });
  // The form posts from the ad page, so its address (with the ad's UTM codes and gclid) is the referer
  const referer = req.headers.get("referer") || "";
  const codes: Record<string, string> = {};
  try { const q = new URL(referer).searchParams; for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "gbraid", "wbraid"]) { const v = q.get(k); if (v) codes[k] = v.slice(0, 200); } } catch { /* no referer */ }
  const ua = req.headers.get("user-agent") || "", ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  const tasks: Promise<boolean>[] = [];
  const hook = env("GHL_SEASON_WEBHOOK_URL"), SITE_KEY = env("NEXT_PUBLIC_TTR_SITE_KEY"), OS_URL = (env("NEXT_PUBLIC_TTR_OS_URL") || "https://portal.ttrdigitalmarketing.com").replace(/\/$/, "");
  if (hook && okUrl(hook)) {
    tasks.push(sent("GoHighLevel webhook", fetch(hook, { method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(5000), body: JSON.stringify({ fullName: name, email, phone, projectAddress: address, source, page_url: referer.slice(0, 500), ...codes }) })));
  }
  if (SITE_KEY) {
    const os = new URLSearchParams({ k: SITE_KEY, p: "/patios-walkways/", r: "", u: codes.gclid || codes.utm_source ? `${ORIGIN}/patios-walkways/?${new URLSearchParams(codes)}` : `${ORIGIN}/patios-walkways/?utm_source=google&utm_medium=cpc&utm_campaign=season-end-2026`, f_name: name, f_phone: phone, f_email: email, f_message: `${address ? `Project address: ${address}. ` : ""}${source}` });
    tasks.push(sent("TTR OS /api/site/form", fetch(`${OS_URL}/api/site/form`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": ua || "Mozilla/5.0 (alphahardscapes.com form)", "x-forwarded-for": ip, origin: ORIGIN }, body: os, signal: AbortSignal.timeout(5000) })));
  }
  const done = await Promise.all(tasks);
  if (!done.some(Boolean)) return Response.json({ ok: false, error: "We could not send that. Please call (472) 203-3284." }, { status: 502 });
  return Response.json({ ok: true });
}
