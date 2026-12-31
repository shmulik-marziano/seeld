// letter-read entrypoint (verify_jwt=false: readers have no JWT). See ./handler.ts.
import { createLetterReadHandler } from "./handler.ts";
import { denoEnv, envPresence } from "../_shared/env.ts";
import { createLogger } from "../_shared/logger.ts";
import { createRpc } from "../_shared/db.ts";
import { createMemoryRateLimiter } from "../_shared/rateLimit.ts";

declare const Deno: { serve(h: (req: Request) => Response | Promise<Response>): unknown };

const env = denoEnv();
const log = createLogger({ fn: "letter-read" });
log.info("boot", envPresence(env));
const rpc = env.supabaseUrl && env.secretKey ? createRpc({ url: env.supabaseUrl, apikey: env.secretKey, timeoutMs: 5000 }) : null;

Deno.serve(createLetterReadHandler({ env, rpc, log, limiter: createMemoryRateLimiter() }));
