import { NotFoundError, ForbiddenError } from "../../../lib/errors.js";
import { dashboardRepository } from "../dashboard.repository.js";
import { invalidateMeCache } from "../../auth/auth.service.js";
import {
  studentOverviewCache,
  studentLedgerCache,
  studentTestPerformanceCache,
  studentLeaderboardCache,
  studentPerformanceCache,
  buildStudentOverviewCacheKey,
  buildStudentLedgerCacheKey,
  buildStudentTestPerformanceCacheKey,
  buildStudentLeaderboardCacheKey,
  buildStudentPerformanceCacheKey,
  getOrWarmStudentCache,
} from "./student.cache.js";

function buildAttendanceResult(attendanceSummary, studentBatches) {
  const attByBatch = Object.fromEntries(
    attendanceSummary.map((r) => [r.batchId, { total: r.total, present: r.present }])
  );
  const attTotalAll = attendanceSummary.reduce((s, r) => s + r.total, 0);
  const attPresentAll = attendanceSummary.reduce((s, r) => s + r.present, 0);

  return {
    overall: {
      total: attTotalAll,
      present: attPresentAll,
      percentage: attTotalAll > 0 ? Math.round((attPresentAll / attTotalAll) * 100) : 0,
    },
    byBatch: studentBatches.map((b) => {
      const stats = attByBatch[b.batchId] || { total: 0, present: 0 };
      return {
        batchId: b.batchId,
        batchName: b.batchName,
        total: stats.total,
        present: stats.present,
        percentage: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0,
      };
    }),
  };
}

function buildTestsResult(testsByBatchRows, testCountResult, batchNameMap) {
  const byTest = testsByBatchRows.map((m) => ({
    testId: m.testId,
    title: m.title,
    subject: m.subject,
    date: new Date(m.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    score: m.score ?? 0,
    maxMarks: m.maxMarks,
    percentage: m.maxMarks > 0 ? Math.round(((m.score ?? 0) / m.maxMarks) * 100) : 0,
    batchName: batchNameMap[m.batchId] || "Unknown",
  }));

  const attempted = byTest.length;
  const avgPercentage = attempted > 0
    ? Math.round(byTest.reduce((s, t) => s + t.percentage, 0) / attempted)
    : 0;

  return {
    overall: { totalTests: testCountResult[0]?.count ?? 0, attempted, avgPercentage },
    byTest,
  };
}

function buildAssignmentsResult(assignmentSummaryRows, studentBatches) {
  const totalAssignments = assignmentSummaryRows.reduce((s, r) => s + r.total, 0);
  const totalCompleted = assignmentSummaryRows.reduce((s, r) => s + r.completed, 0);
  const assignmentByBatchMap = Object.fromEntries(assignmentSummaryRows.map(r => [r.batchId, r]));

  return totalAssignments > 0 ? {
    overall: {
      total: totalAssignments,
      completed: totalCompleted,
      percentage: Math.round((totalCompleted / totalAssignments) * 100),
    },
    byBatch: studentBatches.map((b) => {
      const stats = assignmentByBatchMap[b.batchId] || { total: 0, completed: 0 };
      return {
        batchId: b.batchId,
        batchName: b.batchName,
        total: stats.total,
        completed: stats.completed,
        percentage: stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0,
      };
    }),
  } : { overall: { total: 0, completed: 0, percentage: 0 }, byBatch: [] };
}

export const studentDashboardService = {
  async getStudentOverview(userId, instituteId) {
    const cacheKey = buildStudentOverviewCacheKey(userId, instituteId);
    const cached = studentOverviewCache.getSync(cacheKey);
    if (cached) return cached;

    await getOrWarmStudentCache(userId, instituteId);
    return studentOverviewCache.getSync(cacheKey);
  },

  async getStudentLedger(userId, instituteId) {
    const cacheKey = buildStudentLedgerCacheKey(userId, instituteId);
    const cached = studentLedgerCache.getSync(cacheKey);
    if (cached) return cached;

    await getOrWarmStudentCache(userId, instituteId);
    return studentLedgerCache.getSync(cacheKey);
  },

  async getStudentTestPerformance(userId, instituteId) {
    const cacheKey = buildStudentTestPerformanceCacheKey(userId, instituteId);
    const cached = studentTestPerformanceCache.getSync(cacheKey);
    if (cached) return cached;

    await getOrWarmStudentCache(userId, instituteId);
    return studentTestPerformanceCache.getSync(cacheKey);
  },

  async getStudentLeaderboard(userId, instituteId) {
    const cacheKey = buildStudentLeaderboardCacheKey(userId, instituteId);
    const cached = studentLeaderboardCache.getSync(cacheKey);
    if (cached) return cached;

    await getOrWarmStudentCache(userId, instituteId);
    return studentLeaderboardCache.getSync(cacheKey);
  },

  // Fix #1: Collapsed 7 serial round-trips → 3 parallel groups.
  // Before: fetch student → fetch batches → fetch attendance → (sequential) fetch tests, count, assignments, completions
  // After:  Group A (student + batches) → Group B (attendance + tests + count + assignments in parallel) → Group C (completions)
  async getStudentPerformance(studentId, instituteId, role, userId) {
    if (role !== "owner" && role !== "super_admin" && role !== "teacher") {
      throw new ForbiddenError("Only authorized staff can view student performance reports");
    }

    if (role === "teacher") {
      const isAuthorized = await dashboardRepository.checkTeacherStudentSharedBatch(userId, studentId);
      if (!isAuthorized) {
        throw new ForbiddenError("You are not authorized to view this student's performance");
      }
    }

    return studentPerformanceCache.getOrBuild(buildStudentPerformanceCacheKey(studentId, instituteId), async () => {
      // ── Single Concurrent Fetch Wave ──
      const [
        [studentRow],
        studentBatches,
        attendanceSummary,
        testsByBatchRows,
        testCountResult,
        assignmentSummaryRows,
      ] = await Promise.all([
        dashboardRepository.findStudentWithUser(studentId, instituteId),
        dashboardRepository.findStudentBatches(studentId, instituteId),
        dashboardRepository.findStudentAttendanceSummaryByBatch(studentId, instituteId),
        dashboardRepository.findStudentTests(studentId),
        dashboardRepository.countTestsForStudentBatches(studentId),
        dashboardRepository.findStudentAssignmentSummaryByBatch(studentId),
      ]);

      if (!studentRow) throw new NotFoundError("Student not found");

      const batchNameMap = Object.fromEntries(studentBatches.map((b) => [b.batchId, b.batchName]));

      const attendanceResult = buildAttendanceResult(attendanceSummary, studentBatches);
      const testsResult = buildTestsResult(testsByBatchRows, testCountResult, batchNameMap);
      const assignmentsResult = buildAssignmentsResult(assignmentSummaryRows, studentBatches);

      const compositeScore = Math.round(
        testsResult.overall.avgPercentage * 0.50 +
        attendanceResult.overall.percentage * 0.30 +
        assignmentsResult.overall.percentage * 0.20
      );

      return {
        student: {
          id: studentRow.id,
          name: studentRow.name,
          email: studentRow.email,
          standard: studentRow.standard,
          phone: studentRow.phone,
          parentName: studentRow.parentName,
          parentPhone: studentRow.parentPhone,
        },
        batches: studentBatches,
        attendance: attendanceResult,
        tests: testsResult,
        assignments: assignmentsResult,
        compositeScore,
      };
    });
  },
};
