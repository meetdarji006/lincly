import { Redis } from "@upstash/redis";
import { env } from "../config/env.js";
import { logger } from "../middleware/logger.js";

/**
 * Upstash Redis REST client.
 *
 * Exported as `null` when UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN
 * are not configured so callers can gracefully fall back to in-memory behaviour
 * in development.  In production both env vars are required.
 *
 * Usage:
 *   import { redis } from "../lib/redis.js";
 *   if (redis) { await redis.set("key", "value", { ex: 60 }); }
 */
let redis = null;

if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
  redis = new Redis({
    url:   env.UPSTASH_REDIS_REST_URL,
    token: env.UPSTASH_REDIS_REST_TOKEN,
  });
  logger.info("[Redis] Upstash Redis client initialised");
} else {
  logger.warn("[Redis] UPSTASH_REDIS_REST_URL / TOKEN not set — using in-process fallbacks (not safe in cluster mode)");
}

export { redis };
