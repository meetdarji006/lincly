import { createCoalescingCache } from "../../../lib/cache.js";
import { dashboardRepository } from "../dashboard.repository.js";
import { eq, sql } from "drizzle-orm";
import { db } from "../../../db/index.js";
import { students } from "../../../db/schema/students.js";
import { batches } from "../../../db/schema/batches.js";

// ── Cache Instances ──

export const ownerOverviewCache = createCoalescingCache(20 * 60 * 1000);
export const ownerBatchesCache = createCoalescingCache(20 * 60 * 1000);

// ── Key Builders ──

export function buildOwnerOverviewCacheKey(instituteId) {
  return `owner-overview:${instituteId}`;
}

export function buildOwnerBatchesCacheKey(instituteId) {
  return `owner-batches:${instituteId}`;
}

// ── Cache Warmers ──

// Fix #5: Map-based in-flight promise — concurrent requests share the warm.
const ownerInflight = new Map();

async function warmOwnerCaches(instituteId) {
  const [analysis, totalTeachers, [{ count: totalStudents }], [{ count: totalBatches }]] = await Promise.all([
    dashboardRepository.findBatchStatsFromMaterializedView(instituteId),
    dashboardRepository.countTeachersByInstitute(instituteId),
    db.select({ count: sql`count(*)`.mapWith(Number) }).from(students).where(eq(students.instituteId, instituteId)),
    db.select({ count: sql`count(*)`.mapWith(Number) }).from(batches).where(eq(batches.instituteId, instituteId)),
  ]);

  const count = analysis.length;
  const totalAttendance = analysis.reduce((s, b) => s + b.avgAttendance, 0);
  const totalScore = analysis.reduce((s, b) => s + b.avgTestScore, 0);

  const overview = {
    totalBatches,
    totalStudents,
    totalTeachers,
    avgAttendance: count > 0 ? Math.round(totalAttendance / count) : 0,
    avgTestScore: count > 0 ? Math.round(totalScore / count) : 0,
  };

  ownerOverviewCache.set(buildOwnerOverviewCacheKey(instituteId), overview);
  ownerBatchesCache.set(buildOwnerBatchesCacheKey(instituteId), { analysis });
}

export function getOrWarmOwnerCache(instituteId) {
  // Fix #5: share in-flight promise with concurrent callers
  if (ownerInflight.has(instituteId)) return ownerInflight.get(instituteId);

  const promise = warmOwnerCaches(instituteId)
    .finally(() => ownerInflight.delete(instituteId));

  ownerInflight.set(instituteId, promise);
  return promise;
}

// ── Invalidators ──

export function invalidateOwnerOverview(instituteId) {
  ownerOverviewCache.invalidate(buildOwnerOverviewCacheKey(instituteId));
}

export function invalidateOwnerBatches(instituteId) {
  ownerBatchesCache.invalidate(buildOwnerBatchesCacheKey(instituteId));
}

export function invalidateOwnerBatchAnalysis(instituteId) {
  invalidateOwnerOverview(instituteId);
  invalidateOwnerBatches(instituteId);
}
