import type { Attribution } from "./attribution";

/** What the GoHighLevel webhook and TTR OS receive for a website lead (no server-only code, so tests can use it). */

export type Lead = {
  form: string;
  fields: Record<string, string>;
  page: string;
  tag?: string;
  /** The visitor ticked the (optional) box for texts about their project, appointments and quotes */
  smsConsent?: boolean;
  /** The visitor ticked the (optional) box for marketing texts */
  smsMarketingConsent?: boolean;
  attribution?: Attribution;
  userAgent?: string;
  ip?: string;
};

function phoneE164(raw = "") {
  const d = raw.replace(/\D/g, "");
  if (d.length === 10) return `+1${d}`;
  if (d.length === 11 && d.startsWith("1")) return `+${d}`;
  return raw.trim();
}


/** First field whose label matches. */
export function pick(fields: Record<string, string>, re: RegExp) {
  const key = Object.keys(fields).find((k) => re.test(k));
  return key ? fields[key] : "";
}

export const isTestLead = (name: string) => /^\s*TTR TEST\b/i.test(name);

/** The JSON sent to the GoHighLevel inbound webhook (also used by the tests). */
export function ghlPayload(lead: Lead, now = new Date()) {
  const f = lead.fields;
  const name = pick(f, /^(full )?name$/i) || f.name || "";
  const phone = pick(f, /phone/i);
  const [first, ...rest] = name.trim().split(/\s+/);
  const a = lead.attribution || {};
  const test = isTestLead(name);
  const message = pick(f, /message|details|describe/i);
  // Every answer also goes out under a plain key made from its label (describe_your_project,
  // estimated_budget, project_address), so a webhook mapping can pick any answer by name
  const flat = Object.fromEntries(Object.entries(f).filter(([k]) => k.trim()).map(([k, v]) => [k.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""), v]));
  return {
    ...flat,
    source: "Website form",
    form: lead.form,
    tags: ["website-lead", ...(lead.tag ? [lead.tag] : []), ...(test ? ["ttr-test"] : [])],
    test,
    submitted_at: now.toISOString(),
    name,
    first_name: first || "",
    last_name: rest.join(" "),
    email: pick(f, /e-?mail/i),
    phone: phoneE164(phone),
    phone_raw: phone,
    address: pick(f, /address/i),
    postal_code: pick(f, /zip|postal/i),
    service_needed: pick(f, /service/i),
    budget: pick(f, /budget/i),
    sms_consent: lead.smsConsent ? "yes" : "no",
    sms_marketing_consent: lead.smsMarketingConsent ? "yes" : "no",
    message,
    project_details: message,
    description: message,
    page_url: lead.page,
    landing_url: a.landing_url || "",
    referrer: a.referrer || "",
    utm_source: a.utm_source || "",
    utm_medium: a.utm_medium || "",
    utm_campaign: a.utm_campaign || "",
    utm_term: a.utm_term || "",
    utm_content: a.utm_content || "",
    gclid: a.gclid || a.gbraid || a.wbraid || "",
    fbclid: a.fbclid || "",
    msclkid: a.msclkid || "",
    fields: f,
  };
}

/** The form-encoded TTR OS lead copy (same fields as the TTR OS tracker sends from the live site). */
export function ttrOsPayload(lead: Lead, siteKey: string) {
  const g = ghlPayload(lead);
  const page = (() => { try { return new URL(lead.page).pathname; } catch { return "/"; } })();
  // everything but the contact fields and the SMS consent tick goes into the message
  const other = Object.entries(lead.fields).filter(([k, v]) => !/^(full )?name$|phone|e-?mail|address/i.test(k) && k !== "name" && k.trim() && v !== "on");
  const message = [g.test ? "TEST" : "", lead.form, ...other.map(([k, v]) => `${k}: ${v}`)].filter(Boolean).join(" | ");
  return new URLSearchParams({
    k: siteKey,
    p: page,
    r: g.referrer,
    u: g.landing_url || lead.page, // the landing address carries the UTM and gclid codes, as on the live site
    f_name: g.name,
    f_phone: g.phone_raw,
    f_email: g.email,
    f_address: g.address,
    f_form: lead.form,
    f_sms_consent: g.sms_consent,
    f_sms_marketing_consent: g.sms_marketing_consent,
    f_message: message.slice(0, 2000),
    ...(g.test ? { f_test: "1" } : {}),
  });
}

