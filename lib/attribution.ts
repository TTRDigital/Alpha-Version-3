/**
 * Where a visitor came from: the first page of their visit with its ad and campaign codes (UTM, gclid),
 * and the referrer. Saved for the browser session on the first page view, sent with every form.
 */
export const ATTRIBUTION_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "gbraid", "wbraid", "fbclid", "msclkid"] as const;
export type Attribution = Partial<Record<(typeof ATTRIBUTION_KEYS)[number] | "landing_url" | "referrer", string>>;

const STORE = "alpha_attribution";

/** Call on every page load: keeps the first landing of the session, and newer ad codes if a later visit brings them. */
export function captureAttribution() {
  try {
    const url = new URL(window.location.href);
    const saved = readAttribution();
    const codes: Attribution = {};
    for (const k of ATTRIBUTION_KEYS) {
      const v = url.searchParams.get(k);
      if (v) codes[k] = v.slice(0, 200);
    }
    const hasCodes = Object.keys(codes).length > 0;
    if (saved.landing_url && !hasCodes) return;
    const next: Attribution = hasCodes || !saved.landing_url ? { landing_url: url.href.slice(0, 500), referrer: document.referrer.slice(0, 500), ...codes } : saved;
    window.sessionStorage.setItem(STORE, JSON.stringify(next));
  } catch {
    /* storage blocked: the form still sends the page address */
  }
}

export function readAttribution(): Attribution {
  try {
    return JSON.parse(window.sessionStorage.getItem(STORE) || "{}") as Attribution;
  } catch {
    return {};
  }
}

/** Server side: keep only the known keys, as short plain strings. */
export function cleanAttribution(raw: unknown): Attribution {
  const out: Attribution = {};
  if (!raw || typeof raw !== "object") return out;
  for (const k of [...ATTRIBUTION_KEYS, "landing_url", "referrer"] as const) {
    const v = (raw as Record<string, unknown>)[k];
    if (typeof v === "string" && v.trim()) out[k] = v.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, k === "landing_url" || k === "referrer" ? 500 : 200);
  }
  return out;
}
