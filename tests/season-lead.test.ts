import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/season-lead/route.ts";

const VISITOR = { fullName: "Jane Testerson", email: "jane.t@example.com", phone: "(203) 555-0147", projectAddress: "12 Elm St, Cheshire" };

// The route's bot guard (TTR-4668) answers "ok" and sends nothing when the form was sent under 2.5 s after the first touch
// (ttr_ms, added by the page) or more than 4 times in 10 minutes from one address. Its counts live in the module, so they
// carry across tests: each send here is a person who took a few seconds, from an address of their own (documentation range).
const PERSON_MS = "6000";
let lastOctet = 0;
const nextAddress = () => `198.51.100.${++lastOctet}`;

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
    fd.set("ttr_ms", PERSON_MS);
    const res = await POST(new Request("https://alphahardscapes.com/api/season-lead", { method: "POST", body: fd, headers: { referer: "https://alphahardscapes.com/patios-walkways/?gclid=x", "x-forwarded-for": nextAddress() } }));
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
    fd.set("ttr_ms", PERSON_MS);
    const address = nextAddress();
    const res = await POST(new Request("https://alphahardscapes.com/api/season-lead", { method: "POST", body: fd, headers: { referer: "https://alphahardscapes.com/patios-walkways/", "x-forwarded-for": address } }));
    return { status: res.status, logs, calls, address };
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
  assert.equal(new URLSearchParams(raw).get("ttr_ip"), r.address);
  // The site judges the fill time itself; TTR OS's own floor is 3 s, so passing ttr_ms on would refuse sends of 2.5 to 3 s.
  assert.equal(new URLSearchParams(raw).get("ttr_ms"), null, "the fill time is not passed on to TTR OS");
});

test("signed: a lead TTR OS refused, or an empty 204, is not sent when TTR OS is the only destination", async () => {
  const refused = await submitSigned(200, { ok: false, outcome: "refused", reason: "rate_limit" });
  assert.equal(refused.status, 502);
  assert.match(refused.logs.join("\n"), /answered 200 \(outcome refused, reason rate_limit\)/);
  for (const v of Object.values(VISITOR)) assert.ok(!refused.logs.join("\n").includes(v), "no visitor data in the logs");
  assert.equal((await submitSigned(204, null)).status, 502);
  assert.equal((await submitSigned(401, { ok: false, outcome: "refused", reason: "signature" })).status, 502);
});

// The bot guard still refuses what it is meant to: the answer is a normal "ok", nothing reaches GHL or TTR OS, nothing is logged.
async function guarded(fields: Record<string, string | null>, address = nextAddress()) {
  const env = { ...process.env };
  process.env.GHL_SEASON_WEBHOOK_URL = "https://services.leadconnectorhq.com/hooks/SECRET123/webhook-trigger/abc";
  process.env.NEXT_PUBLIC_TTR_SITE_KEY = "site-key";
  process.env.NEXT_PUBLIC_TTR_OS_URL = "https://portal.example.com";
  const realFetch = globalThis.fetch, realError = console.error;
  const logs: string[] = [], sentTo: string[] = [];
  console.error = (...a: unknown[]) => { logs.push(a.map(String).join(" ")); };
  globalThis.fetch = (async (url: string) => { sentTo.push(String(url)); return new Response("{}", { status: 200 }); }) as typeof fetch;
  try {
    const fd = new FormData();
    for (const [k, v] of Object.entries({ ...VISITOR, ttr_ms: PERSON_MS, ...fields })) if (v !== null) fd.set(k, v);
    const res = await POST(new Request("https://alphahardscapes.com/api/season-lead", { method: "POST", body: fd, headers: { referer: "https://alphahardscapes.com/patios-walkways/", "x-forwarded-for": address } }));
    return { status: res.status, body: (await res.json()) as { ok: boolean }, sentTo, logs };
  } finally {
    globalThis.fetch = realFetch; console.error = realError; process.env = env;
  }
}
const refused = (r: Awaited<ReturnType<typeof guarded>>) => {
  assert.equal(r.status, 200);
  assert.equal(r.body.ok, true, "a bot gets a normal answer");
  assert.deepEqual(r.sentTo, [], "nothing is sent to GHL or TTR OS");
  assert.equal(r.logs.length, 0);
};

test("guard: a person's send (over 2.5 s, own address) reaches GHL and TTR OS", async () => {
  const r = await guarded({});
  assert.equal(r.body.ok, true);
  assert.equal(r.sentTo.length, 2);
  assert.equal((await guarded({ ttr_ms: "2500" })).sentTo.length, 2, "2.5 s exactly is not too fast");
});

test("guard: sent under 2.5 s after the first touch, or with no fill time at all, is refused", async () => {
  refused(await guarded({ ttr_ms: "2499" }));
  refused(await guarded({ ttr_ms: "300" }));
  refused(await guarded({ ttr_ms: "0" }));
  refused(await guarded({ ttr_ms: null }));
  refused(await guarded({ ttr_ms: "soon" }));
});

test("guard: the fifth send in 10 minutes from one address is refused; another address still gets through", async () => {
  const address = nextAddress();
  for (let i = 0; i < 4; i++) assert.equal((await guarded({}, address)).sentTo.length, 2, `send ${i + 1} from the address goes through`);
  refused(await guarded({}, address));
  refused(await guarded({}, address));
  assert.equal((await guarded({})).sentTo.length, 2);
});

test("guard: the hidden website field, links and seller pitches are refused", async () => {
  refused(await guarded({ website: "http://spam.example" }));
  refused(await guarded({ projectAddress: "see https://spam.example" }));
  refused(await guarded({ fullName: "SEO Services Team" }));
  refused(await guarded({ projectAddress: "We can help you rank on Google" }));
  refused(await guarded({ fullName: "12345" }));
});
