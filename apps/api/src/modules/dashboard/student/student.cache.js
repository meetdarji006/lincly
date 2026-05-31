import { createCoalescingCache } from "../../../lib/cache.js";
import { NotFoundError } from "../../../lib/errors.js";
import { dashboardRepository } from "../dashboard.repository.js";

// ── Cache Instances ──

export const studentOverviewCache = createCoalescingCache(5 * 60 * 1000);
export const studentLedgerCache = createCoalescingCache(2 * 60 * 1000);
export const studentTestPerformanceCache = createCoalescingCache(5 * 60 * 1000);
export const studentLeaderboardCache = createCoalescingCache(5 * 60 * 1000);
export const studentPerformanceCache = createCoalescingCache(2 * 60 * 1000);

// ── Key Builders ──

export function buildStudentOverviewCacheKey(userId, instituteId) {
  return `overview:${instituteId}:${userId}`;
}

export function buildStudentLedgerCacheKey(userId, instituteId) {
  return `ledger:${instituteId}:${userId}`;
}

export function buildStudentTestPerformanceCacheKey(userId, instituteId) {
  return `test-perf:${instituteId}:${userId}`;
}

export function buildStudentLeaderboardCacheKey(userId, instituteId) {
  return `leaderboard:${instituteId}:${userId}`;
}

export function buildStudentPerformanceCacheKey(studentId, instituteId) {
  return `performance:${instituteId}:${studentId}`;
}

// ── Cache Warmers ──

// Fix #5: Map-based in-flight promise instead of Set lock.
// Old Set lock returned undefined to concurrent callers; now they all await the same promise.
const studentInflight = new Map();

// Fix #3: primaryBatchId is passed in from getOrWarmStudentCache so the
// leaderboard fetch starts in the same parallel wave as attendance/test queries.
async function warmStudentCaches(student, studentBatches, instituteId, primaryBatchId) {
  if (!student) return;

  // All data that only depends on student.id fires in one parallel wave,
  // including the leaderboard which previously ran in a sequential second wave.
  const [
    attendanceStats,
    recentAttendance,
    studentMarks,
    leaderboardResult,
  ] = await Promise.all([
    dashboardRepository.findAttendanceStats(student.id, instituteId),
    dashboardRepository.findRecentAttendanceForLedger(student.id, instituteId, 7),
    dashboardRepository.findRecentStudentTests(student.id, 3),
    // Fix #3: leaderboard now runs concurrently with the other three queries
    primaryBatchId
      ? Promise.all([
          dashboardRepository.findTopLeaderboard(primaryBatchId, 5),
          dashboardRepository.findStudentRank(student.id, primaryBatchId),
        ])
      : Promise.resolve(null),
  ]);

  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const previousMonthKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;
  const currentMonthStats = attendanceStats[currentMonthKey]?.stats || { TOTAL: 0, PRESENT: 0 };
  const previousMonthStats = attendanceStats[previousMonthKey]?.stats || { TOTAL: 0, PRESENT: 0 };

  const overviewData = {
    student,
    batches: studentBatches,
    attendance: attendanceStats,
    pulse: {
      currentMonth: currentMonthStats.TOTAL > 0
        ? Math.round((currentMonthStats.PRESENT / currentMonthStats.TOTAL) * 100) : 0,
      previousMonth: previousMonthStats.TOTAL > 0
        ? Math.round((previousMonthStats.PRESENT / previousMonthStats.TOTAL) * 100) : 0,
    },
  };

  const ledger = recentAttendance.map((r) => ({ date: r.date, status: r.status }));
  const testPerformance = studentMarks.map((m) => ({
    id: m.testId,
    subject: `${m.subject} - ${m.title}`,
    score: m.score ?? 0,
    total: m.maxMarks,
    date: new Date(m.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
  }));

  let leaderboardData = null;
  if (leaderboardResult) {
    const [leaderboard, studentRank] = leaderboardResult;
    const withUser = leaderboard.map((entry) => ({
      studentId: entry.studentId,
      name: entry.name,
      score: entry.compositeScore,
      total: 100,
      percentage: entry.compositeScore,
      rank: entry.rank,
      isCurrentUser: entry.studentId === student.id,
    }));
    if (studentRank && !leaderboard.some((e) => e.studentId === student.id)) {
      withUser.push({
        studentId: student.id,
        name: "You",
        score: studentRank.compositeScore,
        total: 100,
        percentage: studentRank.compositeScore,
        rank: studentRank.rank,
        isCurrentUser: true,
      });
    }
    leaderboardData = withUser.length > 0 ? withUser : null;
  }

  studentOverviewCache.set(buildStudentOverviewCacheKey(student.userId, instituteId), overviewData);
  studentLedgerCache.set(buildStudentLedgerCacheKey(student.userId, instituteId), { ledger });
  studentTestPerformanceCache.set(buildStudentTestPerformanceCacheKey(student.userId, instituteId), {
    testPerformance: testPerformance.length > 0 ? testPerformance : null,
  });
  studentLeaderboardCache.set(buildStudentLeaderboardCacheKey(student.userId, instituteId), {
    leaderboard: leaderboardData,
  });
}

export function getOrWarmStudentCache(userId, instituteId) {
  const warmKey = `${instituteId}:${userId}`;

  // Fix #5: return the in-flight promise to all concurrent callers instead of dropping them.
  if (studentInflight.has(warmKey)) return studentInflight.get(warmKey);

  const promise = (async () => {
    const [[student], studentBatches] = await Promise.all([
      dashboardRepository.findStudentByUserId(userId, instituteId),
      dashboardRepository.findStudentBatchesByUserId(userId, instituteId),
    ]);
    if (!student) throw new NotFoundError("Student profile not found");
    // Fix #3: resolve primaryBatchId here so warmStudentCaches can use it immediately
    const primaryBatchId = studentBatches[0]?.batchId ?? null;
    await warmStudentCaches(student, studentBatches, instituteId, primaryBatchId);
  })().finally(() => studentInflight.delete(warmKey));

  studentInflight.set(warmKey, promise);
  return promise;
}

// ── Invalidators ──

export function invalidateStudentOverview(userId, instituteId) {
  studentOverviewCache.invalidate(buildStudentOverviewCacheKey(userId, instituteId));
}

export function invalidateStudentLedger(userId, instituteId) {
  studentLedgerCache.invalidate(buildStudentLedgerCacheKey(userId, instituteId));
}

export function invalidateStudentTestPerformance(userId, instituteId) {
  studentTestPerformanceCache.invalidate(buildStudentTestPerformanceCacheKey(userId, instituteId));
}

export function invalidateStudentLeaderboard(userId, instituteId) {
  studentLeaderboardCache.invalidate(buildStudentLeaderboardCacheKey(userId, instituteId));
}

export function invalidateStudentPerformance(studentId, instituteId) {
  studentPerformanceCache.invalidate(buildStudentPerformanceCacheKey(studentId, instituteId));
}

export function invalidateStudentDashboard(userId, instituteId) {
  invalidateStudentOverview(userId, instituteId);
  invalidateStudentLedger(userId, instituteId);
  invalidateStudentTestPerformance(userId, instituteId);
  invalidateStudentLeaderboard(userId, instituteId);
}

export function invalidateStudentDashboards(userIdMap, instituteId) {
  for (const userId of Object.values(userIdMap)) {
    if (!userId) continue;
    studentOverviewCache.invalidate(buildStudentOverviewCacheKey(userId, instituteId));
    studentLedgerCache.invalidate(buildStudentLedgerCacheKey(userId, instituteId));
    studentTestPerformanceCache.invalidate(buildStudentTestPerformanceCacheKey(userId, instituteId));
    studentLeaderboardCache.invalidate(buildStudentLeaderboardCacheKey(userId, instituteId));
  }
}
