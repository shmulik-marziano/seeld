// letter-read: one anonymous reading report from an open annual letter (public/letters-reading.js) -> api.letter_read_record.
// The page sends text/plain in no-cors mode, so it never reads the answer: 204 when stored, an error code otherwise.
//
// Gates: Origin allowlist, known bots by user agent, 4 KB body, a closed list of fields, a memory limit per address (keyed
// hash, never logged or passed on) and an hourly cap in the database. The address and the user agent stop here.
import { corsHeaders, preflight } from "../_shared/cors.ts";
import { errorResponse, HttpError } from "../_shared/errors.ts";
import type { Logger } from "../_shared/logger.ts";
import type { RateLimiter } from "../_shared/rateLimit.ts";
import { requestIdFor } from "../_shared/request.ts";
import { type Rpc, RpcError } from "../_shared/db.ts";
import type { Env } from "../_shared/env.ts";
import { clientIp } from "../_shared/ip.ts";
import { shortHash } from "../_shared/secret.ts";

export interface LetterReadDeps {
  env: Env;
  rpc: Rpc | null;
  log: Logger;
  limiter: RateLimiter;
}

const MAX_BYTES = 4096;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const LETTER = /^[a-z0-9-]{1,40}$/;
const NUMBERS = ["pages", "first", "max", "seen", "turns", "seconds"] as const;
const BOT = /bot\b|crawl|spider|slurp|headless|lighthouse|pagespeed|facebookexternalhit|preview|scanner|phantomjs|puppeteer|playwright|^whatsapp\/|^curl|^python|^node|^$/i;

export function isBot(ua: string | null): boolean {
  return BOT.test((ua ?? "").trim());
}

/** The report with exactly the known fields, or null. Anything else the page might send is dropped, not stored. */
export function cleanReport(raw: unknown): { visit: string; letter: string; report: Record<string, unknown> } | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.visit !== "string" || !UUID.test(o.visit) || typeof o.letter !== "string" || !LETTER.test(o.letter)) return null;
  if (o.device !== "phone" && o.device !== "tablet" && o.device !== "computer") return null;
  const report: Record<string, unknown> = { device: o.device, again: o.again === true, touched: o.touched === true };
  for (const k of NUMBERS) {
    const n = o[k];
    if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || n > 99999) return null;
    report[k] = n;
  }
  const clicks: Record<string, number> = {};
  if (o.clicks && typeof o.clicks === "object" && !Array.isArray(o.clicks)) {
    for (const [k, n] of Object.entries(o.clicks as Record<string, unknown>).slice(0, 40)) {
      if (/^[a-z0-9:/?=&#._-]{1,80}$/.test(k) && typeof n === "number" && Number.isInteger(n) && n > 0) clicks[k] = Math.min(n, 99);
    }
  }
  report.clicks = clicks;
  return { visit: o.visit, letter: o.letter, report };
}

export function createLetterReadHandler(d: LetterReadDeps): (req: Request) => Promise<Response> {
  return async (req) => {
    const rid = requestIdFor(req);
    const origin = req.headers.get("origin");
    const headers = { ...corsHeaders(origin, d.env.allowedOrigins), "cache-control": "no-store" };
    const pre = preflight(req, d.env.allowedOrigins);
    if (pre) return pre;
    const log = d.log.child({ requestId: rid });
    const done = () => new Response(null, { status: 204, headers: { ...headers, "x-request-id": rid } });
    try {
      if (req.method !== "POST") throw new HttpError("method_not_allowed", "POST only");
      if (!origin || !d.env.allowedOrigins.includes(origin)) throw new HttpError("forbidden", "Origin not allowed", { details: { field: "origin" } });
      if (isBot(req.headers.get("user-agent"))) return done();
      const ip = clientIp(req.headers);
      const mem = await d.limiter.consume(`letter:${ip ? await shortHash(ip) : "none"}`, 120, 60);
      if (!mem.allowed) throw new HttpError("rate_limited", "Too many requests", { headers: { "retry-after": String(mem.retryAfterSec) } });

      if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) throw new HttpError("payload_too_large", "Report too large");
      const text = await req.text();
      if (text.length > MAX_BYTES) throw new HttpError("payload_too_large", "Report too large");
      let raw: unknown;
      try { raw = JSON.parse(text); } catch { throw new HttpError("bad_request", "Invalid JSON"); }
      const clean = cleanReport(raw);
      if (!clean) throw new HttpError("bad_request", "Invalid report");
      if (!d.rpc) throw new HttpError("unavailable", "Not configured");
      try {
        const stored = await d.rpc.call<boolean>("letter_read_record", { p_visit: clean.visit, p_letter: clean.letter, p_report: clean.report });
        if (stored === false) log.warn("letter read not stored (hourly cap or an old visit)");
      } catch (e) {
        const status = e instanceof RpcError ? e.status : 0;
        log.error("letter_read_record failed", { code: e instanceof RpcError ? e.code : "unknown", status });
        throw new HttpError(status === 400 ? "bad_request" : "unavailable", "Report not stored");
      }
      return done();
    } catch (e) {
      return errorResponse(e, rid, headers);
    }
  };
}
