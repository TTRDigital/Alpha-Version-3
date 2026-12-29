import "server-only";

import { ghlPayload, ttrOsPayload, pick, type Lead } from "./lead-payload";
import { answerOf, prepareSend, type Answer } from "./ttr-os-signed.ts";

export type { Lead };

/**
 * Delivers a website form submission, server-side. Every destination is optional and
 * configured with environment variables only (see .env.example); no address is kept in the code:
 * - GHL_WEBHOOK_URL: Alpha's GoHighLevel inbound webhook (flat JSON)
 * - NEXT_PUBLIC_TTR_SITE_KEY (+ NEXT_PUBLIC_TTR_OS_URL): the TTR OS lead copy (POST /api/site/form, the same
 *   endpoint and fields the TTR OS tracker uses on the live site; the site's forms carry data-ttr-skip so the
 *   tracker does not send a second copy). With TTR_FORM_SECRET (server only) the copy is signed and counts only when
 *   TTR OS answers that it kept it (lib/ttr-os-signed.ts, TTR-4129); without it, TTR OS's empty 204 can't tell.
 * - RESEND_API_KEY + LEAD_EMAIL_TO (+ LEAD_EMAIL_FROM): email notification
 * A test lead (name starting "TTR TEST") is tagged "ttr-test" in GoHighLevel and marked TEST in TTR OS.
 */

const ORIGIN = "https://alphahardscapes.com";

function clean(v: string | undefined) {
  return v?.trim().replace(/^["']|["']$/g, "").trim() || "";
}

/** Where a request went, for the logs: host and path only (a webhook address can hold a secret; never the visitor's data). */
const where = (url: string) => { try { const u = new URL(url); return `${u.host}${u.pathname.replace(/\/hooks\/.*$/, "/hooks/…")}`; } catch { return "?"; } };

/** A 2xx is delivered; a 5xx or 429 is worth one more try. */
const plain = async (res: Response): Promise<Answer> => ({ delivered: res.ok, retry: res.status === 429 || res.status >= 500 });

async function post(url: string, init: RequestInit, judge: (res: Response) => Promise<Answer> = plain) {
  let last: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(8000), cache: "no-store" });
      const answer = await judge(res);
      if (answer.delivered) return;
      last = new Error(`${where(url)} answered ${res.status}${answer.why ? ` (${answer.why})` : ""}`);
      if (!answer.retry) break;
    } catch (err) {
      last = new Error(`${where(url)} unreachable (${(err as Error)?.name || "error"})`);
    }
    await new Promise((r) => setTimeout(r, 600));
  }
  throw last;
}

export async function deliverLead(lead: Lead) {
  const f = lead.fields;
  const name = pick(f, /^(full )?name$/i) || f.name || "";
  const email = pick(f, /e-?mail/i);
  const tasks: Promise<void>[] = [];

  const webhook = clean(process.env.GHL_WEBHOOK_URL);
  if (/^https?:\/\//.test(webhook)) {
    tasks.push(post(webhook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ghlPayload(lead)) }));
  }

  // Read by name at run time (a NEXT_PUBLIC_ value would otherwise be fixed at build time)
  const siteKey = clean(process.env["NEXT_PUBLIC_TTR_SITE_KEY"]);
  if (siteKey) {
    const os = (clean(process.env["NEXT_PUBLIC_TTR_OS_URL"]) || "https://portal.ttrdigitalmarketing.com").replace(/\/$/, "");
    const send = prepareSend(
      ttrOsPayload(lead, siteKey),
      { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": lead.userAgent || "Mozilla/5.0 (alphahardscapes.com form)", ...(lead.ip ? { "X-Forwarded-For": lead.ip } : {}), Origin: ORIGIN },
      lead.ip || "",
    );
    tasks.push(post(`${os}/api/site/form`, { method: "POST", headers: send.headers, body: send.body }, (res) => answerOf(res, send.signed)));
  }

  const resendKey = clean(process.env.RESEND_API_KEY);
  const to = clean(process.env.LEAD_EMAIL_TO);
  if (resendKey && to) {
    const rows = Object.entries(f)
      .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0"><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`)
      .join("");
    tasks.push(
      post("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: clean(process.env.LEAD_EMAIL_FROM) || "Alpha Hardscapes Website <onboarding@resend.dev>",
          to: to.split(/[,;]\s*/),
          reply_to: email || undefined,
          subject: `New ${lead.form || "website"} submission${name ? ` from ${name}` : ""}`,
          html: `<p>New submission on <a href="${esc(lead.page)}">${esc(lead.page)}</a></p><table>${rows}</table>`,
        }),
      }),
    );
  }

  if (!tasks.length) {
    console.warn("[lead] No delivery configured (GHL_WEBHOOK_URL, NEXT_PUBLIC_TTR_SITE_KEY or RESEND_API_KEY + LEAD_EMAIL_TO). Form:", lead.form);
    return false;
  }
  const results = await Promise.allSettled(tasks);
  const failed = results.filter((r) => r.status === "rejected");
  for (const r of failed) console.error("[lead] delivery failed", (r as PromiseRejectedResult).reason);
  return failed.length < results.length;
}

function esc(s: string) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export async function verifyRecaptcha(token: string | null, ip?: string | null) {
  const secret = clean(process.env.RECAPTCHA_SECRET_KEY);
  if (!secret) return true; // not configured: accept (Elementor still shows the checkbox)
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token, ...(ip ? { remoteip: ip } : {}) });
  try {
    const res = await fetch("https://www.google.com/recaptcha/api/siteverify", { method: "POST", body, signal: AbortSignal.timeout(6000) });
    const json = (await res.json()) as { success?: boolean };
    return Boolean(json.success);
  } catch {
    return true; // Google unreachable: do not lose the lead
  }
}
