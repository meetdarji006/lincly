import { ForbiddenError } from "../../../lib/errors.js";
import { logger } from "../../../middleware/logger.js";
import {
  ownerOverviewCache,
  ownerBatchesCache,
  buildOwnerOverviewCacheKey,
  buildOwnerBatchesCacheKey,
  getOrWarmOwnerCache,
} from "./owner.cache.js";

// Stale-while-revalidate helper:
// If cached data exists (even expired), return it immediately and refresh in background.
// Only blocks on the very first request (truly empty cache).
function serveStaleOrWait(cache, cacheKey, instituteId) {
  const fresh = cache.getSync(cacheKey);
  if (fresh) return Promise.resolve(fresh);

  const stale = cache.getStale(cacheKey);
  if (stale) {
    // Serve stale immediately; kick off background refresh (non-blocking).
    if (!cache.isExpired(cacheKey + "__refreshing")) {
      // Debounce: a refresh is already in-flight, skip.
    } else {
      // Fix #10: set a 60s TTL on the lock so a crashed refresh doesn't block forever.
      cache.set(cacheKey + "__refreshing", true, 60_000);
      getOrWarmOwnerCache(instituteId).catch((err) => {
        logger.error({ err }, "[OwnerDashboard] Background refresh failed");
      }).finally(() => {
        cache.invalidate(cacheKey + "__refreshing");
      });
    }
    return Promise.resolve(stale);
  }

  // Truly cold cache — must block and wait.
  return getOrWarmOwnerCache(instituteId).then(() => cache.getSync(cacheKey));
}

export const ownerDashboardService = {
  async getOwnerOverview(instituteId, role) {
    if (role !== "owner" && role !== "super_admin") {
      throw new ForbiddenError("Only institute owners can view this data");
    }
    return serveStaleOrWait(ownerOverviewCache, buildOwnerOverviewCacheKey(instituteId), instituteId);
  },

  async getOwnerBatches(instituteId, role) {
    if (role !== "owner" && role !== "super_admin") {
      throw new ForbiddenError("Only institute owners can view this data");
    }
    return serveStaleOrWait(ownerBatchesCache, buildOwnerBatchesCacheKey(instituteId), instituteId);
  },
  async getOwnerDashboard(instituteId, role) {
    if (role !== "owner" && role !== "super_admin") {
      throw new ForbiddenError("Only institute owners can view this data");
    }
    // Both caches are warmed together — serve both from the same warm call.
    const [overview, batches] = await Promise.all([
      serveStaleOrWait(ownerOverviewCache, buildOwnerOverviewCacheKey(instituteId), instituteId),
      serveStaleOrWait(ownerBatchesCache, buildOwnerBatchesCacheKey(instituteId), instituteId),
    ]);
    return { overview, analysis: batches?.analysis ?? [] };
  },
};
