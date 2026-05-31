import {
  teacherOverviewCache,
  teacherBatchesCache,
  buildTeacherOverviewCacheKey,
  buildTeacherBatchesCacheKey,
  getOrWarmTeacherCache,
} from "./teacher.cache.js";

export const teacherDashboardService = {
  async getTeacherOverview(userId, instituteId) {
    const cacheKey = buildTeacherOverviewCacheKey(userId, instituteId);
    const cached = teacherOverviewCache.getSync(cacheKey);
    if (cached) return cached;

    await getOrWarmTeacherCache(userId, instituteId);
    return teacherOverviewCache.getSync(cacheKey);
  },

  async getTeacherBatches(userId, instituteId) {
    const cacheKey = buildTeacherBatchesCacheKey(userId, instituteId);
    const cached = teacherBatchesCache.getSync(cacheKey);
    if (cached) return cached;

    await getOrWarmTeacherCache(userId, instituteId);
    return teacherBatchesCache.getSync(cacheKey);
  },
};
