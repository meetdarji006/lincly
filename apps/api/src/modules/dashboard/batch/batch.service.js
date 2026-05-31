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
  getOrWarmBatchAnalysisCache,
} from "./batch.cache.js";

export const batchDashboardService = {
  async getBatchOverview(batchId, instituteId) {
    const cacheKey = buildBatchOverviewCacheKey(batchId, instituteId);
    const cached = batchOverviewCache.getSync(cacheKey);
    if (cached) return cached;

    await getOrWarmBatchAnalysisCache(batchId, instituteId);
    return batchOverviewCache.getSync(cacheKey);
  },

  async getBatchAttendance(batchId, instituteId) {
    const cacheKey = buildBatchAttendanceCacheKey(batchId, instituteId);
    const cached = batchAttendanceCache.getSync(cacheKey);
    if (cached) return cached;

    await getOrWarmBatchAnalysisCache(batchId, instituteId);
    return batchAttendanceCache.getSync(cacheKey);
  },

  async getBatchPerformance(batchId, instituteId) {
    const cacheKey = buildBatchPerformanceCacheKey(batchId, instituteId);
    const cached = batchPerformanceCache.getSync(cacheKey);
    if (cached) return cached;

    await getOrWarmBatchAnalysisCache(batchId, instituteId);
    return batchPerformanceCache.getSync(cacheKey);
  },

  async getBatchAssignments(batchId, instituteId) {
    const cacheKey = buildBatchAssignmentsCacheKey(batchId, instituteId);
    const cached = batchAssignmentsCache.getSync(cacheKey);
    if (cached) return cached;

    await getOrWarmBatchAnalysisCache(batchId, instituteId);
    return batchAssignmentsCache.getSync(cacheKey);
  },

  async getBatchTeachers(batchId, instituteId) {
    const cacheKey = buildBatchTeachersCacheKey(batchId, instituteId);
    const cached = batchTeachersCache.getSync(cacheKey);
    if (cached) return cached;

    await getOrWarmBatchAnalysisCache(batchId, instituteId);
    return batchTeachersCache.getSync(cacheKey);
  },
};
