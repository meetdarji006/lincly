import { dashboardRepository } from "../dashboard.repository.js";
import { logger } from "../../../middleware/logger.js";
import { db } from "../../../db/index.js";
import { sql } from "drizzle-orm";

const recalculationLocks = new Map();
const pendingTimers = new Map();
const DEBOUNCE_MS = 60000; // 60 seconds to batch mutations

function getLockKey(batchId, instituteId) {
  return `${instituteId}:${batchId}`;
}

/** Converts a UUID string deterministically to a positive 32-bit integer for PG lock */
function getNumericLockId(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash);
}

class LeaderboardScheduler {
  cancelPending(batchId, instituteId) {
    const lockKey = getLockKey(batchId, instituteId);
    const timer = pendingTimers.get(lockKey);
    if (timer) {
      clearTimeout(timer);
      pendingTimers.delete(lockKey);
    }
  }

  async recalculate(batchId, instituteId) {
    const lockKey = getLockKey(batchId, instituteId);

    if (recalculationLocks.has(lockKey)) return false;
    recalculationLocks.set(lockKey, true);

    const lockId = 990000 + (getNumericLockId(batchId) % 100000);
    const start = performance.now();

    try {
      // Coordinate across clustered processes using distributed DB lock
      const lockResult = await db.execute(sql`SELECT pg_try_advisory_lock(${lockId}) as acquired`);
      const acquired = lockResult.rows?.[0]?.acquired ?? lockResult[0]?.acquired;
      if (!acquired) {
        logger.info(`[Leaderboard] Skip recalculation for batch ${batchId} — locked by another process core.`);
        return false;
      }

      const [batchStudents, testScores, attendanceMap, assignmentData] = await Promise.all([
        dashboardRepository.findBatchLeaderboardData(batchId),
        dashboardRepository.findBatchTestScoresForLeaderboard(batchId),
        dashboardRepository.findBatchAttendanceForLeaderboard(batchId, instituteId),
        dashboardRepository.findBatchAssignmentsForLeaderboard(batchId),
      ]);

      if (batchStudents.length === 0) {
        await dashboardRepository.clearLeaderboardBatch(batchId);
        logger.info(`[Leaderboard] Cleared empty batch ${batchId}`);
        return true;
      }

      const { byStudent: testByStudent, totalMaxMarks } = testScores;
      const { byStudent: assignByStudent, totalAssignments } = assignmentData;

      const scored = batchStudents.map((s) => {
        const sid = s.studentId;
        const testPct = totalMaxMarks > 0 ? ((testByStudent.get(sid) ?? 0) / totalMaxMarks) * 100 : 0;
        const aStat = attendanceMap.get(sid) ?? null;
        const attPct = aStat ? (aStat.present / aStat.total) * 100 : 0;
        const asgn = assignByStudent.get(sid) ?? null;
        const assignPct = asgn ? (asgn.completed / asgn.total) * 100 : 0;

        const compositeScore = Math.round(
          (testPct * 0.50 + attPct * 0.30 + assignPct * 0.20) * 100
        ) / 100;

        return {
          studentId: sid,
          attendanceScore: Math.round(attPct * 100) / 100,
          testScore: Math.round(testPct * 100) / 100,
          assignmentScore: Math.round(assignPct * 100) / 100,
          compositeScore,
        };
      });

      scored.sort((a, b) => b.compositeScore - a.compositeScore);

      const entries = scored.map((s, i) => ({ ...s, rank: i + 1 }));

      await dashboardRepository.upsertLeaderboardBatch(batchId, entries, batchStudents);

      const elapsed = performance.now() - start;
      logger.info(`[Leaderboard] batch=${batchId} students=${entries.length} duration=${Math.round(elapsed)}ms`);

      return true;
    } catch (err) {
      logger.error({ err, batchId }, `[Leaderboard] Failed to recalculate batch ${batchId}`);
      return false;
    } finally {
      await db.execute(sql`SELECT pg_advisory_unlock(${lockId})`).catch(() => {});
      recalculationLocks.delete(lockKey);
    }
  }

  schedule(batchId, instituteId) {
    const lockKey = getLockKey(batchId, instituteId);

    if (pendingTimers.has(lockKey)) return;

    pendingTimers.set(
      lockKey,
      setTimeout(async () => {
        pendingTimers.delete(lockKey);
        try {
          await this.recalculate(batchId, instituteId);
        } catch (err) {
          logger.error({ err, batchId }, `[Leaderboard] Background recalculation failed for batch ${batchId}`);
        }
      }, DEBOUNCE_MS)
    );
  }

  shutdown() {
    for (const timer of pendingTimers.values()) clearTimeout(timer);
    pendingTimers.clear();
    recalculationLocks.clear();
  }
}

export const leaderboardScheduler = new LeaderboardScheduler();

export const cancelPendingRecalculation = leaderboardScheduler.cancelPending.bind(leaderboardScheduler);
export const recalculateBatchLeaderboard = leaderboardScheduler.recalculate.bind(leaderboardScheduler);
export const scheduleLeaderboardRecalculation = leaderboardScheduler.schedule.bind(leaderboardScheduler);
