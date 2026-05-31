import { createCoalescingCache } from "../../../lib/cache.js";
import { NotFoundError } from "../../../lib/errors.js";
import { dashboardRepository } from "../dashboard.repository.js";

// ── Cache Instances ──

export const teacherOverviewCache = createCoalescingCache(5 * 60 * 1000);
export const teacherBatchesCache = createCoalescingCache(5 * 60 * 1000);

// ── Key Builders ──

export function buildTeacherOverviewCacheKey(userId, instituteId) {
  return `teacher-overview:${instituteId}:${userId}`;
}

export function buildTeacherBatchesCacheKey(userId, instituteId) {
  return `teacher-batches:${instituteId}:${userId}`;
}

// ── Cache Warmers ──

// Fix #5: Map-based in-flight promise — concurrent requests share the warm.
const teacherInflight = new Map();

async function warmTeacherCaches(userId, instituteId) {
  // Phase 1: resolve teacher identity (teacher.id needed for subject lookup)
  const [teacher] = await dashboardRepository.findTeacherByUserId(userId, instituteId);
  if (!teacher) throw new NotFoundError("Teacher profile not found");

  const teacherSubjects = await dashboardRepository.findTeacherSubjects(teacher.id);
  const batchIds = [...new Set(teacherSubjects.map((s) => s.batchId))];

  if (batchIds.length === 0) {
    teacherOverviewCache.set(buildTeacherOverviewCacheKey(userId, instituteId), { totalBatches: 0, totalStudents: 0, avgAttendance: 0, avgTestScore: 0 });
    teacherBatchesCache.set(buildTeacherBatchesCacheKey(userId, instituteId), []);
    return;
  }

  // Fix #2: bulk test score query + batch list + MV stats all run in parallel (was N+1 queries)
  const [batchList, batchStats, avgScoreMap] = await Promise.all([
    dashboardRepository.findBatchesByIds(batchIds),
    dashboardRepository.findBatchStatsByIdsFromMaterializedView(batchIds),
    dashboardRepository.findTeacherBatchAverageTestScores(teacher.id, batchIds),
  ]);

  const statsMap = Object.fromEntries(
    batchStats.map((r) => [
      r.batch_id,
      {
        totalStudents: Number(r.total_students || 0),
        avgAttendance: Math.round(Number(r.avg_attendance_percentage || 0)),
      },
    ])
  );

  const batches = batchList.map((batch) => {
    const stats = statsMap[batch.id] || { totalStudents: 0, avgAttendance: 0 };
    return {
      batchId: batch.id,
      batchName: batch.name,
      standard: batch.standard,
      totalStudents: stats.totalStudents,
      avgAttendance: stats.avgAttendance,
      avgTestScore: avgScoreMap[batch.id] ?? 0,
    };
  });

  const totalStudents = batches.reduce((s, b) => s + b.totalStudents, 0);
  const totalAttendance = batches.reduce((s, b) => s + b.avgAttendance, 0);
  const totalScore = batches.reduce((s, b) => s + b.avgTestScore, 0);
  const count = batches.length;

  const overview = {
    totalBatches: count,
    totalStudents,
    avgAttendance: count > 0 ? Math.round(totalAttendance / count) : 0,
    avgTestScore: count > 0 ? Math.round(totalScore / count) : 0,
  };

  teacherOverviewCache.set(buildTeacherOverviewCacheKey(userId, instituteId), overview);
  teacherBatchesCache.set(buildTeacherBatchesCacheKey(userId, instituteId), { analysis: batches });
}

export function getOrWarmTeacherCache(userId, instituteId) {
  const warmKey = `${instituteId}:${userId}`;

  // Fix #5: share in-flight promise with concurrent callers
  if (teacherInflight.has(warmKey)) return teacherInflight.get(warmKey);

  const promise = warmTeacherCaches(userId, instituteId)
    .finally(() => teacherInflight.delete(warmKey));

  teacherInflight.set(warmKey, promise);
  return promise;
}

// ── Invalidators ──

export function invalidateTeacherOverview(userId, instituteId) {
  teacherOverviewCache.invalidate(buildTeacherOverviewCacheKey(userId, instituteId));
}

export function invalidateTeacherBatches(userId, instituteId) {
  teacherBatchesCache.invalidate(buildTeacherBatchesCacheKey(userId, instituteId));
}

export function invalidateTeacherDashboard(userId, instituteId) {
  invalidateTeacherOverview(userId, instituteId);
  invalidateTeacherBatches(userId, instituteId);
}
