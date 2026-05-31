import { createCoalescingCache } from "../../lib/cache.js";

export const batchListCache = createCoalescingCache(5 * 60 * 1000);

export function buildBatchListCacheKey(user) {
  return `${user.instituteId}:${user.role}:${user.id}`;
}

export function invalidateBatchListCacheForInstitute(instituteId) {
  if (!instituteId) return;
  batchListCache.invalidatePrefix(`${instituteId}:`);
}
