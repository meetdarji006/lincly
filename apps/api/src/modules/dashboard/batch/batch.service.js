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
import { findTopLeaderboard } from "../leaderboard/leaderboard.repository.js";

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

  async getBatchLeaderboard(batchId) {
    // Leaderboard is stored in the student_leaderboard_stats table which is
    // updated by the LeaderboardScheduler after every test/attendance/assignment change.
    // We fetch top 10 directly — no cache needed as it's an indexed read.
    const rows = await findTopLeaderboard(batchId, 10);
    return rows.map((r) => ({
      studentId: r.studentId,
      name: r.name,
      rank: r.rank,
      percentage: Number(r.compositeScore).toFixed(2),
      attendanceScore: Number(r.attendanceScore).toFixed(2),
      testScore: Number(r.testScore).toFixed(2),
      assignmentScore: Number(r.assignmentScore).toFixed(2),
    }));
  },
};
