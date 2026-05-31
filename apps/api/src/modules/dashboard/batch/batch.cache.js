import { createCoalescingCache } from "../../../lib/cache.js";
import { NotFoundError } from "../../../lib/errors.js";
import { dashboardRepository } from "../dashboard.repository.js";
import { logger } from "../../../middleware/logger.js";

// ── Cache Instances ──

export const batchOverviewCache = createCoalescingCache(10 * 60 * 1000);
export const batchAttendanceCache = createCoalescingCache(10 * 60 * 1000);
export const batchPerformanceCache = createCoalescingCache(10 * 60 * 1000);
export const batchAssignmentsCache = createCoalescingCache(10 * 60 * 1000);
export const batchTeachersCache = createCoalescingCache(10 * 60 * 1000);

// ── Key Builders ──

export function buildBatchOverviewCacheKey(batchId, instituteId) {
  return `${instituteId}:${batchId}:overview`;
}

export function buildBatchAttendanceCacheKey(batchId, instituteId) {
  return `${instituteId}:${batchId}:attendance`;
}

export function buildBatchPerformanceCacheKey(batchId, instituteId) {
  return `${instituteId}:${batchId}:performance`;
}

export function buildBatchAssignmentsCacheKey(batchId, instituteId) {
  return `${instituteId}:${batchId}:assignments`;
}

export function buildBatchTeachersCacheKey(batchId, instituteId) {
  return `${instituteId}:${batchId}:teachers`;
}

// ── Cache Warmers ──

// Fix #5: Map-based in-flight promise — concurrent requests share the warm.
const batchInflight = new Map();

async function warmBatchAnalysisCaches(batchId, instituteId) {
  const summary = await dashboardRepository.findBatchDashboardSummary(batchId);

  let overview, attendance, performance, assignments, teachers;

  if (summary) {
    // P0-01: MV rows are keyed by batch_id only — reject cross-tenant access.
    if (summary.institute_id !== instituteId) {
      throw new NotFoundError("Batch not found");
    }

    const totalStudents = summary.total_students;

    overview = {
      totalStudents,
      activeStudents: summary.active_students,
      standard: summary.standard,
      feeType: summary.fee_type,
      baseFee: summary.base_fee,
      subjects: summary.subjects ?? [],
      teachers: summary.teachers ?? [],
    };

    attendance = {
      overallPct: summary.attendance_stats?.overallPct ?? 0,
      todayPct: summary.attendance_stats?.todayPct ?? 0,
      lowAttendanceStudents: summary.low_attendance_students ?? [],
      trendGraph: summary.attendance_trend ?? [],
    };

    performance = {
      ...(summary.performance_stats || {}),
      topStudents: summary.top_students ?? [],
      testAverages: summary.test_averages ?? [],
    };

    assignments = {
      totalAssigned: summary.total_assignments,
      submissionRate: summary.total_assignments > 0 && totalStudents > 0
        ? Math.round((summary.completed_submissions / (summary.total_assignments * totalStudents)) * 100)
        : 0,
      pendingReview: summary.completed_submissions,
    };

    teachers = (summary.teachers ?? []).map((name) => ({
      name, attendanceTaken: 0, assignmentsGiven: 0, testsCreated: 0,
    }));
  } else {
    const [
      [batchRow],
      [allBatchStudents, assignedSubjects, assignedTeachers],
      attendanceResult,
    ] = await Promise.all([
      dashboardRepository.findBatchById(batchId, instituteId),
      Promise.all([
        dashboardRepository.findBatchStudentsWithUsers(batchId),
        dashboardRepository.findBatchSubjects(batchId),
        dashboardRepository.findBatchTeachers(batchId),
      ]),
      Promise.all([
        dashboardRepository.findBatchAttendanceStats(batchId, instituteId),
        dashboardRepository.findBatchLowAttendanceStudents(batchId),
        dashboardRepository.findBatchAttendanceTrend(batchId),
        dashboardRepository.findBatchAssignmentsById(batchId),
        dashboardRepository.findBatchPerformanceStats(batchId),
        dashboardRepository.findBatchTestAverages(batchId),
        dashboardRepository.findBatchTopStudents(batchId),
        dashboardRepository.findBatchCompletionStats(batchId),
      ]),
    ]);

    if (!batchRow) throw new NotFoundError("Batch not found");

    const [
      { overallPct, todayPct },
      lowAttendanceStudents,
      trendGraph,
      allAssignments,
      performanceStats,
      testAverages,
      topStudents,
      completionStats,
    ] = attendanceResult;

    const totalStudents = allBatchStudents.length;

    overview = {
      totalStudents,
      activeStudents: allBatchStudents.filter((s) => s.isActive).length,
      standard: batchRow.standard,
      feeType: batchRow.feeType,
      baseFee: batchRow.baseFee,
      subjects: assignedSubjects.map((s) => s.name),
      teachers: assignedTeachers.map((t) => t.name),
    };

    attendance = { overallPct, todayPct, lowAttendanceStudents, trendGraph };

    performance = {
      ...performanceStats,
      topStudents,
      testAverages,
    };

    assignments = {
      totalAssigned: allAssignments.length,
      submissionRate: allAssignments.length > 0 && totalStudents > 0
        ? Math.round((completionStats.totalDone / (allAssignments.length * totalStudents)) * 100)
        : 0,
      pendingReview: completionStats.totalDone,
    };

    teachers = assignedTeachers.map((t) => ({
      name: t.name, attendanceTaken: 0, assignmentsGiven: 0, testsCreated: 0,
    }));
  }

  batchOverviewCache.set(buildBatchOverviewCacheKey(batchId, instituteId), overview);
  batchAttendanceCache.set(buildBatchAttendanceCacheKey(batchId, instituteId), attendance);
  batchPerformanceCache.set(buildBatchPerformanceCacheKey(batchId, instituteId), performance);
  batchAssignmentsCache.set(buildBatchAssignmentsCacheKey(batchId, instituteId), assignments);
  batchTeachersCache.set(buildBatchTeachersCacheKey(batchId, instituteId), teachers);
}

export function getOrWarmBatchAnalysisCache(batchId, instituteId) {
  const warmKey = `${instituteId}:${batchId}`;

  // Fix #5: share in-flight promise with concurrent callers
  if (batchInflight.has(warmKey)) return batchInflight.get(warmKey);

  const promise = warmBatchAnalysisCaches(batchId, instituteId)
    .finally(() => batchInflight.delete(warmKey));

  batchInflight.set(warmKey, promise);
  return promise;
}

// ── Invalidators ──

export function invalidateBatchOverview(batchId, instituteId) {
  batchOverviewCache.invalidate(buildBatchOverviewCacheKey(batchId, instituteId));
}

export function invalidateBatchAttendance(batchId, instituteId) {
  batchAttendanceCache.invalidate(buildBatchAttendanceCacheKey(batchId, instituteId));
}

export function invalidateBatchPerformance(batchId, instituteId) {
  batchPerformanceCache.invalidate(buildBatchPerformanceCacheKey(batchId, instituteId));
}

export function invalidateBatchAssignments(batchId, instituteId) {
  batchAssignmentsCache.invalidate(buildBatchAssignmentsCacheKey(batchId, instituteId));
}

export function invalidateBatchTeachers(batchId, instituteId) {
  batchTeachersCache.invalidate(buildBatchTeachersCacheKey(batchId, instituteId));
}

export function invalidateBatchAnalysis(batchId, instituteId) {
  invalidateBatchOverview(batchId, instituteId);
  invalidateBatchAttendance(batchId, instituteId);
  invalidateBatchPerformance(batchId, instituteId);
  invalidateBatchAssignments(batchId, instituteId);
  invalidateBatchTeachers(batchId, instituteId);
}

// ── MV Refresh Debounce ──

let refreshDashboardTimeout = null;

export function triggerBatchDashboardRefresh() {
  if (refreshDashboardTimeout) return;
  refreshDashboardTimeout = setTimeout(async () => {
    refreshDashboardTimeout = null;
    try {
      await dashboardRepository.refreshBatchDashboardSummary();
    } catch (err) {
      logger.error({ err }, "Failed to refresh batch_dashboard_summary materialized view");
    }
  }, 900000);
}
