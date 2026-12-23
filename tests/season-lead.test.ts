import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/season-lead/route.ts";

const VISITOR = { fullName: "Jane Testerson", email: "jane.t@example.com", phone: "(203) 555-0147", projectAddress: "12 Elm St, Cheshire" };

// The route's bot guard (TTR-4668) sends nothing when the form was filled in under 2.5 s (ttr_ms, added by the page) or when it
// comes more than 4 times in 10 minutes from one address. Its counts live in the module, so they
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

// The bot guard still refuses what it is meant to: the answer is a normal "ok", nothing reaches GHL or TTR OS, nothing is logged.
// What could be a person gets an error instead (told, below).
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
// Refused too, but it could be a person: the answer is an error, so the page asks them to call and never shows a false "Thanks".
const told = (r: Awaited<ReturnType<typeof guarded>>, status: number) => {
  assert.equal(r.status, status);
  assert.equal(r.body.ok, false, "the page asks the visitor to call");
  assert.deepEqual(r.sentTo, [], "nothing is sent to GHL or TTR OS");
  assert.equal(r.logs.length, 0);
};

test("guard: a person's send (over 2.5 s, own address) reaches GHL and TTR OS", async () => {
  const r = await guarded({});
  assert.equal(r.body.ok, true);
  assert.equal(r.sentTo.length, 2);
  assert.equal((await guarded({ ttr_ms: "2500" })).sentTo.length, 2, "2.5 s exactly is not too fast");
});

test("guard: a form nobody touched, or sent with no fill time at all, is refused", async () => {
  for (const ttr_ms of ["0", "-5", "", "soon", "NaN", "Infinity", null]) refused(await guarded({ ttr_ms }));
});

test("guard: filled in under 2.5 s is not sent, and the visitor is told (no quiet ok); a second press goes through", async () => {
  const address = nextAddress();
  for (const ttr_ms of ["1", "300", "2499"]) told(await guarded({ ttr_ms }, address), 400);
  for (let i = 0; i < 4; i++) told(await guarded({ ttr_ms: "300" }, address), 400);
  assert.equal((await guarded({ ttr_ms: "4100" }, address)).sentTo.length, 2, "the quick tries did not use up the limit");
});

test("guard: the fifth send in 10 minutes from one address is refused; another address still gets through", async () => {
  const address = nextAddress();
  for (let i = 0; i < 4; i++) assert.equal((await guarded({}, address)).sentTo.length, 2, `send ${i + 1} from the address goes through`);
  told(await guarded({}, address), 429);
  told(await guarded({}, address), 429);
  assert.equal((await guarded({})).sentTo.length, 2);
});

test("a corrected send goes through, however many tries had a mistake in them", async () => {
  const address = nextAddress();
  const mistakes: Record<string, string>[] = [{ phone: "203555" }, { phone: "203555014" }, { email: "jane" }, { fullName: "J" }, { phone: "" }, { email: "jane@" }];
  for (const mistake of mistakes) told(await guarded(mistake, address), 400);
  assert.equal((await guarded({}, address)).sentTo.length, 2);
});

test("guard: a burst from one address gets no more than 4 through, though none of them has finished", async () => {
  const address = nextAddress(), env = { ...process.env }, realFetch = globalThis.fetch;
  process.env.GHL_SEASON_WEBHOOK_URL = "https://services.leadconnectorhq.com/hooks/SECRET123/webhook-trigger/abc";
  delete process.env.NEXT_PUBLIC_TTR_SITE_KEY;
  let sends = 0;
  globalThis.fetch = (async () => { sends++; await new Promise((r) => setTimeout(r, 50)); return new Response("{}", { status: 200 }); }) as typeof fetch;
  try {
    const answers = await Promise.all(Array.from({ length: 20 }, () => {
      const fd = new FormData();
      for (const [k, v] of Object.entries({ ...VISITOR, ttr_ms: PERSON_MS })) fd.set(k, v);
      return POST(new Request("https://alphahardscapes.com/api/season-lead", { method: "POST", body: fd, headers: { "x-forwarded-for": address } }));
    }));
    assert.equal(sends, 4);
    assert.equal(answers.filter((r) => r.status === 429).length, 16);
  } finally {
    globalThis.fetch = realFetch; process.env = env;
  }
});

test("guard: a sender that keeps going stays shut out until it has been quiet for 10 minutes", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const address = nextAddress();
  let through = 0;
  for (let minute = 0; minute < 60; minute++) { if ((await guarded({}, address)).sentTo.length) through++; t.mock.timers.tick(60_000); }
  assert.equal(through, 4);
  t.mock.timers.tick(600_000);
  assert.equal((await guarded({}, address)).sentTo.length, 2);
});

test("guard: the hidden website field is refused, whatever else was typed", async () => {
  refused(await guarded({ website: "http://spam.example" }));
  refused(await guarded({ website: "x", fullName: "Loan Nguyen" }));
});

// Seller words in the name or address used to drop these people while telling them "Thanks" (Dec 18 to this fix).
const REAL_NAMES = ["Seo-yeon Park", "Min Seo", "Seong Kim", "Loan Nguyen", "Ridge Partnership LLC"];
const REAL_ADDRESSES = ["9 Casino Rd, Cheshire", "40 Cheapside Rd", "5 Loantaka Way, Madison", "12 Elm St, email me at jane@example.com", "https://maps.app.goo.gl/abc123", "Unit 4 <rear>, 12 Elm St"];
for (const [field, values] of [["fullName", REAL_NAMES], ["projectAddress", REAL_ADDRESSES]] as const) {
  for (const value of values) {
    test(`a person is never dropped for what they typed: ${field} "${value}" reaches GHL and TTR OS`, async () => {
      const r = await guarded({ [field]: value });
      assert.equal(r.status, 200);
      assert.equal(r.body.ok, true);
      assert.equal(r.sentTo.length, 2);
    });
  }
}

test("a name that is only digits, a link or HTML is not sent, and the visitor is told (no quiet ok)", async () => {
  for (const fullName of ["12345", "https://spam.example", "www.spam.example", "<a href=x>hi</a>"]) {
    const r = await guarded({ fullName });
    assert.equal(r.status, 400, fullName);
    assert.equal(r.body.ok, false, "the page asks the visitor to call");
    assert.deepEqual(r.sentTo, []);
  }
});
