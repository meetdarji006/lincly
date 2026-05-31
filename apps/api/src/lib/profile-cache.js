import { redis } from "./redis.js";
import { createCoalescingCache } from "./cache.js";

const localCache = createCoalescingCache(30 * 1000, 1000);
const REDIS_TTL_SEC = 30;

/**
 * P2-08: shared profile cache for batch-auth (Redis when available, else in-process).
 */
export async function getProfileCached(key, fetcher) {
  if (redis) {
    const rkey = `profile:${key}`;
    try {
      const cached = await redis.get(rkey);
      if (cached) return cached;
      const value = await fetcher();
      if (value) await redis.set(rkey, value, { ex: REDIS_TTL_SEC });
      return value;
    } catch {
      return fetcher();
    }
  }
  return localCache.getOrBuild(key, fetcher);
}

export async function invalidateProfileCache(key) {
  if (redis) {
    try {
      await redis.del(`profile:${key}`);
    } catch {
      /* ignore */
    }
  }
  localCache.invalidate(key);
}
