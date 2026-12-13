import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/season-lead/route.ts";

const VISITOR = { fullName: "Jane Testerson", email: "jane.t@example.com", phone: "(203) 555-0147", projectAddress: "12 Elm St, Cheshire" };

/** Sends the season form with GHL and TTR OS answering the given statuses; returns the visitor's answer and the error log. */
async function submit(ghl: number | "down" | null, ttr: number | "down") {
  const env = { ...process.env };
  if (ghl === null) delete process.env.GHL_SEASON_WEBHOOK_URL;
  else process.env.GHL_SEASON_WEBHOOK_URL = "https://services.leadconnectorhq.com/hooks/SECRET123/webhook-trigger/abc";
  process.env.NEXT_PUBLIC_TTR_SITE_KEY = "site-key";
  process.env.NEXT_PUBLIC_TTR_OS_URL = "https://portal.example.com";
  const realFetch = globalThis.fetch, realError = console.error;
  const logs: string[] = [];
  console.error = (...a: unknown[]) => { logs.push(a.map(String).join(" ")); };
  globalThis.fetch = (async (url: string) => {
    const s = String(url).includes("/api/site/form") ? ttr : ghl;
    if (s === "down") throw Object.assign(new Error("connect ECONNREFUSED"), { name: "TypeError" });
    return new Response("{}", { status: s as number });
  }) as typeof fetch;
  try {
    const fd = new FormData();
    for (const [k, v] of Object.entries(VISITOR)) fd.set(k, v);
    const res = await POST(new Request("https://alphahardscapes.com/api/season-lead", { method: "POST", body: fd, headers: { referer: "https://alphahardscapes.com/patios-walkways/?gclid=x" } }));
    return { status: res.status, body: (await res.json()) as { ok: boolean }, logs };
  } finally {
    globalThis.fetch = realFetch; console.error = realError; process.env = env;
  }
}

for (const code of [403, 404, 422, 500]) {
  test(`TTR OS ${code}: not delivered there, logged with status and path; the visitor still sees "sent" because GHL took it`, async () => {
    const r = await submit(200, code);
    assert.equal(r.status, 200);
    assert.equal(r.body.ok, true);
    const line = r.logs.find((l) => l.includes("TTR OS /api/site/form"));
    assert.ok(line, "the TTR OS miss is in the logs");
    assert.match(line!, new RegExp(`answered ${code}`));
    for (const v of Object.values(VISITOR)) assert.ok(!r.logs.join("\n").includes(v), "no visitor data in the logs");
    assert.ok(!r.logs.join("\n").includes("SECRET123"), "no webhook address in the logs");
  });
  test(`TTR OS ${code} and GHL down: the visitor is asked to call (nothing was delivered)`, async () => {
    const r = await submit("down", code);
    assert.equal(r.status, 502);
    assert.equal(r.body.ok, false);
    assert.equal(r.logs.length, 2);
  });
}

test("TTR OS 2xx alone counts as delivered; nothing logged", async () => {
  const r = await submit(null, 201);
  assert.equal(r.body.ok, true);
  assert.equal(r.logs.length, 0);
});

test("before this fix a 4xx from TTR OS alone counted as sent; now it does not", async () => {
  const r = await submit(null, 422);
  assert.equal(r.status, 502);
});

// Signed send (TTR-4129): with the form secret, TTR OS's copy counts only when it answers ok=true.
async function submitSigned(ttr: number, json: Record<string, unknown> | null) {
  const env = { ...process.env };
  delete process.env.GHL_SEASON_WEBHOOK_URL;
  process.env.NEXT_PUBLIC_TTR_SITE_KEY = "site-key";
  process.env.NEXT_PUBLIC_TTR_OS_URL = "https://portal.example.com";
  process.env.TTR_FORM_SECRET = "f".repeat(64);
  const realFetch = globalThis.fetch, realError = console.error;
  const logs: string[] = [], calls: RequestInit[] = [];
  console.error = (...a: unknown[]) => { logs.push(a.map(String).join(" ")); };
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    calls.push(init);
    return new Response(json === null ? null : JSON.stringify(json), { status: ttr });
  }) as typeof fetch;
  try {
    const fd = new FormData();
    for (const [k, v] of Object.entries(VISITOR)) fd.set(k, v);
    const res = await POST(new Request("https://alphahardscapes.com/api/season-lead", { method: "POST", body: fd, headers: { referer: "https://alphahardscapes.com/patios-walkways/", "x-forwarded-for": "198.51.100.4" } }));
    return { status: res.status, logs, calls };
  } finally {
    globalThis.fetch = realFetch; console.error = realError; process.env = env;
  }
}

test("signed: the send carries the signature and the visitor's address; ok=true is sent", async () => {
  const { createHmac } = await import("node:crypto");
  const r = await submitSigned(200, { ok: true, outcome: "lead", reason: null });
  assert.equal(r.status, 200);
  const raw = String(r.calls[0].body);
  assert.equal((r.calls[0].headers as Record<string, string>)["x-ttr-signature"], createHmac("sha256", "f".repeat(64)).update(raw, "utf8").digest("hex"));
  assert.equal(new URLSearchParams(raw).get("ttr_ip"), "198.51.100.4");
});

test("signed: a lead TTR OS refused, or an empty 204, is not sent when TTR OS is the only destination", async () => {
  const refused = await submitSigned(200, { ok: false, outcome: "refused", reason: "rate_limit" });
  assert.equal(refused.status, 502);
  assert.match(refused.logs.join("\n"), /answered 200 \(outcome refused, reason rate_limit\)/);
  for (const v of Object.values(VISITOR)) assert.ok(!refused.logs.join("\n").includes(v), "no visitor data in the logs");
  assert.equal((await submitSigned(204, null)).status, 502);
  assert.equal((await submitSigned(401, { ok: false, outcome: "refused", reason: "signature" })).status, 502);
});
