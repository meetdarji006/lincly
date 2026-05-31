import { createCoalescingCache } from "../../lib/cache.js";

export const assignmentListCache = createCoalescingCache(10 * 60 * 1000);

export function buildAssignmentListCacheKey({ batchId, instituteId, dueDate, batchSubjectId, page, limit }) {
  return `${batchId}:${instituteId}:${dueDate || ""}:${batchSubjectId || ""}:${page}:${limit}`;
}

export function invalidateAssignmentListCache(batchId, instituteId) {
  assignmentListCache.invalidatePrefix(`${batchId}:${instituteId}:`);
}
