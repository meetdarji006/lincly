import { and, eq, sql, inArray } from "drizzle-orm";
import { db } from "../../../db/index.js";
import { batches, batchSubjects } from "../../../db/schema/batches.js";
import { teachers } from "../../../db/schema/teachers.js";
import { tests, testMarks } from "../../../db/schema/tests.js";

export async function countTeachersByInstitute(instituteId) {
  const [{ total }] = await db
    .select({ total: sql`count(*)`.mapWith(Number) })
    .from(teachers)
    .where(eq(teachers.instituteId, instituteId));
  return Number(total);
}

export async function findTeacherByUserId(userId, instituteId) {
  return db.select({ id: teachers.id, userId: teachers.userId })
    .from(teachers)
    .where(and(eq(teachers.userId, userId), eq(teachers.instituteId, instituteId)));
}

export async function findTeacherSubjects(teacherId) {
  return db.select({ batchId: batchSubjects.batchId, subjectName: batchSubjects.subjectName })
    .from(batchSubjects)
    .where(eq(batchSubjects.teacherId, teacherId));
}

export async function findBatchesByIds(batchIds) {
  if (batchIds.length === 0) return [];
  return db.select({ id: batches.id, name: batches.name, standard: batches.standard })
    .from(batches)
    .where(inArray(batches.id, batchIds));
}

// Fix #2: Replaced N+1 per-batch queries with a single bulk SQL query grouped by batch_id.
// Old: one DB round-trip per batch (5 batches = 5 queries).
// New: one query returning all batch scores at once.
export async function findTeacherBatchAverageTestScores(teacherId, batchIds) {
  if (batchIds.length === 0) return {};
  const rows = await db.execute(sql`
    SELECT
      t.batch_id,
      COALESCE(ROUND(SUM(tm.marks_obtained)::numeric / NULLIF(SUM(t.max_marks), 0) * 100), 0)::int AS avg_test_score
    FROM tests t
    JOIN test_marks tm ON tm.test_id = t.id
    WHERE t.batch_id IN (${sql.join(batchIds.map(id => sql`${id}`), sql`, `)})
      AND t.subject_name IN (
        SELECT subject_name FROM batch_subjects WHERE teacher_id = ${teacherId} AND batch_id = t.batch_id
      )
      AND tm.marks_obtained IS NOT NULL
      AND t.max_marks > 0
    GROUP BY t.batch_id
  `);
  return Object.fromEntries(rows.rows.map(r => [r.batch_id, Number(r.avg_test_score)]));
}

// Kept for backwards compatibility (used nowhere after this fix, but safe to keep)
export async function findTeacherBatchAverageTestScore(teacherId, batchId) {
  const scores = await findTeacherBatchAverageTestScores(teacherId, [batchId]);
  return scores[batchId] ?? 0;
}
