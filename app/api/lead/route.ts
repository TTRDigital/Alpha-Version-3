import { NextResponse, type NextRequest } from "next/server";
import { deliverLead, verifyRecaptcha } from "@/lib/lead";
import { cleanAttribution } from "@/lib/attribution";
import { formByKey, getSettings } from "@/lib/content";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Bots fill a form faster than this; people nearly always need several seconds. */
const MIN_FILL_MS = 2500;
const reply = (ok: boolean, message: string, status = 200, extra: object = {}) => NextResponse.json({ ok, message, ...extra }, { status });

/**
 * Receives the site's quote forms. The fields arrive by field ID and are sent on under the live
 * form's labels (Name, Phone, Email, Project Address, ...), with the live form's name and tag, to
 * Alpha's GoHighLevel webhook (GHL_WEBHOOK_URL) and to TTR OS, server-side, with where the visitor came from
 * (landing page, UTM codes, gclid). Then the visitor goes to that form's thank-you page.
 */
export async function POST(req: NextRequest) {
  let body: { formKey?: string; fields?: Record<string, string>; page?: string; website?: string; elapsed?: number; token?: string; attribution?: unknown };
  try {
    body = await req.json();
  } catch {
    return reply(false, "Invalid request.", 400);
  }
  const settings = await getSettings();
  const form = formByKey(settings, body.formKey);
  if (!form) return reply(false, "Unknown form.", 400);
  const redirect = form.redirect || "/thank-you/";
  // Spam guard: honeypot and fill time. Nothing is sent. A filled honeypot gets a normal-looking answer; a fast fill could be a
  // person, so they are told, and a second press goes through once the time is over.
  if (body.website) return reply(true, "ok", 200, { redirect });
  if (typeof body.elapsed === "number" && body.elapsed < MIN_FILL_MS) return reply(false, "Something went wrong. Please call us at (475) 227-6896.", 400);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!(await verifyRecaptcha(body.token || null, ip))) return reply(false, "Please try again, or call us at (475) 227-6896.", 400);

  const fields: Record<string, string> = {};
  for (const f of form.fields) {
    const raw = String(body.fields?.[f.id] ?? "").replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, " ").trim().slice(0, 2000);
    if (f.required && !raw) return reply(false, `Please fill in ${f.label || f.placeholder || "all required fields"}.`, 422);
    if (!raw) continue;
    const label = f.label || f.id;
    fields[label] = f.type === "acceptance" ? "on" : raw; // as the live Elementor form sent it
  }
  // SMS consent is optional: an unticked box is a valid answer ("no"), sent on so Alpha only texts people who ticked it
  const smsConsent = form.fields.some((f) => f.type === "acceptance" && /^(on|true|yes|1)$/i.test(String(body.fields?.[f.id] ?? "").trim()));
  const reachable = Object.entries(fields).some(([k, v]) => /phone|e-?mail/i.test(k) && v);
  if (!reachable) return reply(false, "Please add a phone number or email so we can reach you.", 422);

  const delivered = await deliverLead({ form: form.name, fields, page: String(body.page || req.headers.get("referer") || "").slice(0, 500), tag: form.tag, smsConsent, attribution: cleanAttribution(body.attribution), userAgent: req.headers.get("user-agent") || undefined, ip });
  if (!delivered) return reply(false, "Something went wrong. Please call us at (475) 227-6896.", 502);
  return reply(true, "Your submission was successful.", 200, { redirect });
}
