// Barrel file — re-exports all cache instances, key builders, warmers, and invalidators
// from domain subdirectories. All existing external importers continue to work unchanged.

export * from "./student/student.cache.js";
export * from "./batch/batch.cache.js";
export * from "./teacher/teacher.cache.js";
export * from "./owner/owner.cache.js";

// ── Bulk Institute Invalidation ──
// Consolidated here because it spans all four cache domains.

import {
  studentOverviewCache,
  studentLedgerCache,
  studentTestPerformanceCache,
  studentLeaderboardCache,
  studentPerformanceCache,
} from "./student/student.cache.js";
import {
  batchOverviewCache,
  batchAttendanceCache,
  batchPerformanceCache,
  batchAssignmentsCache,
  batchTeachersCache,
  buildBatchOverviewCacheKey,
  buildBatchAttendanceCacheKey,
  buildBatchPerformanceCacheKey,
  buildBatchAssignmentsCacheKey,
  buildBatchTeachersCacheKey,
} from "./batch/batch.cache.js";
import {
  teacherOverviewCache,
  teacherBatchesCache,
} from "./teacher/teacher.cache.js";
import {
  ownerOverviewCache,
  ownerBatchesCache,
  buildOwnerOverviewCacheKey,
  buildOwnerBatchesCacheKey,
} from "./owner/owner.cache.js";

export function invalidateInstituteDashboards(instituteId) {
  if (!instituteId) return;
  studentOverviewCache.invalidatePrefix(`overview:${instituteId}:`);
  studentLedgerCache.invalidatePrefix(`ledger:${instituteId}:`);
  studentTestPerformanceCache.invalidatePrefix(`test-perf:${instituteId}:`);
  studentLeaderboardCache.invalidatePrefix(`leaderboard:${instituteId}:`);
  studentPerformanceCache.invalidatePrefix(`performance:${instituteId}:`);
  teacherOverviewCache.invalidatePrefix(`teacher-overview:${instituteId}:`);
  teacherBatchesCache.invalidatePrefix(`teacher-batches:${instituteId}:`);
  ownerOverviewCache.invalidate(buildOwnerOverviewCacheKey(instituteId));
  ownerBatchesCache.invalidate(buildOwnerBatchesCacheKey(instituteId));
  batchOverviewCache.invalidatePrefix(`${instituteId}:`);
  batchAttendanceCache.invalidatePrefix(`${instituteId}:`);
  batchPerformanceCache.invalidatePrefix(`${instituteId}:`);
  batchAssignmentsCache.invalidatePrefix(`${instituteId}:`);
  batchTeachersCache.invalidatePrefix(`${instituteId}:`);
}
