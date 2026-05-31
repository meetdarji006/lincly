import { createCoalescingCache } from "./cache.js";
import { redis } from "./redis.js";

const LOCAL_TTL_MS = 60 * 1000;
const REDIS_TTL_SEC = 5 * 60;

const localCache = createCoalescingCache(LOCAL_TTL_MS);

/**
 * Load subscription for plan-guard (avoids circular import with payment.service).
 * @param {() => Promise<object|null>} fetchSubscription
 */
export async function getCachedSubscription(ownerId, fetchSubscription) {
  const key = `sub:${ownerId}`;

  if (redis) {
    try {
      const cached = await redis.get(key);
      if (cached) return cached;

      const sub = await fetchSubscription();
      if (sub) {
        await redis.set(key, sub, { ex: REDIS_TTL_SEC });
      }
      return sub;
    } catch {
      return fetchSubscription();
    }
  }

  return localCache.getOrBuild(key, fetchSubscription);
}

/** Call after any subscription create/update/expire. */
export async function invalidateSubscriptionCache(ownerId) {
  const key = `sub:${ownerId}`;
  if (redis) {
    try {
      await redis.del(key);
    } catch {
      /* ignore */
    }
  }
  localCache.invalidate(key);
}
