// deno test supabase/functions/letter-read
import assert from "node:assert/strict";
import { cleanReport, createLetterReadHandler, isBot } from "./handler.ts";
import { createMemoryRateLimiter } from "../_shared/rateLimit.ts";
import { mockRpc, rpcError, silentLog, testEnv } from "../_shared/test_helpers.ts";
import type { RpcScript } from "../_shared/test_helpers.ts";

const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1";
const REPORT = {
  visit: "3f0f3a0e-6f0e-4b9f-9d0a-0f5a1c2b3d4e", letter: "2026", device: "phone", again: false,
  pages: 26, first: 1, max: 9, seen: 9, turns: 8, seconds: 95, touched: true, clicks: { "/calculators": 1, pdf: 2 },
};

function setup(script: RpcScript = () => true) {
  const lines: string[] = [];
  const rpc = mockRpc(script);
  return { rpc, lines, h: createLetterReadHandler({ env: testEnv(), rpc, log: silentLog(lines), limiter: createMemoryRateLimiter() }) };
}
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("https://x/functions/v1/letter-read", {
    method: "POST", body: typeof body === "string" ? body : JSON.stringify(body),
    headers: { origin: "https://seeld.co.il", "content-type": "text/plain;charset=UTF-8", "user-agent": PHONE, "x-forwarded-for": "203.0.113.7", ...headers },
  });

Deno.test("a report is stored with the known fields only; 204 and no body", async () => {
  const { h, rpc, lines } = setup();
  const r = await h(post({ ...REPORT, email: "someone@example.com", name: "x" }));
  assert.equal(r.status, 204);
  assert.equal(rpc.calls.length, 1);
  assert.equal(rpc.calls[0].fn, "letter_read_record");
  const { visit, letter, ...report } = REPORT;
  assert.deepEqual(rpc.calls[0].args, { p_visit: visit, p_letter: letter, p_report: report });
  const sent = JSON.stringify(rpc.calls) + lines.join("");
  for (const secret of ["203.0.113.7", "iPhone OS", "someone@example.com"]) assert.ok(!sent.includes(secret), secret);
});

Deno.test("another origin, no origin and GET are refused before the database", async () => {
  const { h, rpc } = setup();
  assert.equal((await h(post(REPORT, { origin: "https://evil.example" }))).status, 403);
  const bare = post(REPORT);
  bare.headers.delete("origin");
  assert.equal((await h(bare)).status, 403);
  assert.equal((await h(new Request("https://x", { headers: { origin: "https://seeld.co.il" } }))).status, 405);
  assert.equal(rpc.calls.length, 0);
});

Deno.test("bots are answered 204 and never counted", async () => {
  const { h, rpc } = setup();
  for (const ua of ["Mozilla/5.0 (compatible; bingbot/2.0)", "WhatsApp/2.24.1 A", "facebookexternalhit/1.1", "Mozilla/5.0 HeadlessChrome/140.0", ""]) {
    assert.equal((await h(post(REPORT, { "user-agent": ua }))).status, 204, ua);
  }
  assert.equal(rpc.calls.length, 0);
  assert.equal(isBot(PHONE), false);
  assert.equal(isBot("Mozilla/5.0 (Linux; Android 16; SM-S931B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0 Mobile Safari/537.36"), false);
});

Deno.test("malformed reports: 400, oversized: 413, nothing stored", async () => {
  const { h, rpc } = setup();
  for (const bad of ["not json", [], { ...REPORT, visit: "me" }, { ...REPORT, letter: "../x" }, { ...REPORT, seconds: -1 }, { ...REPORT, max: "9" }, { ...REPORT, device: "tv" }]) {
    assert.equal((await h(post(bad))).status, 400);
  }
  assert.equal((await h(post({ ...REPORT, pad: "x".repeat(5000) }))).status, 413);
  assert.equal(rpc.calls.length, 0);
});

Deno.test("click names outside the closed alphabet are dropped", () => {
  const c = cleanReport({ ...REPORT, clicks: { "/calculators": 3, "Someone Name": 1, "a@b.c": 1, pdf: 500, x: 0 } });
  assert.deepEqual(c?.report.clicks, { "/calculators": 3, pdf: 99 });
});

Deno.test("database errors: 503 (or 400) without details; the memory limit answers 429", async () => {
  const down = setup(() => { throw rpcError(0, "network"); });
  const r = await down.h(post(REPORT));
  assert.equal(r.status, 503);
  assert.equal((await r.json()).error.details, undefined);
  assert.equal((await setup(() => { throw rpcError(400, "PT400", "invalid_input:report"); }).h(post(REPORT))).status, 400);
  const { h } = setup();
  let last = 0;
  for (let i = 0; i < 121; i++) last = (await h(post(REPORT))).status;
  assert.equal(last, 429);
});
