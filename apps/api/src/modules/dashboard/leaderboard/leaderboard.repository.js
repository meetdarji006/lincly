import { and, eq, sql, inArray } from "drizzle-orm";
import { db } from "../../../db/index.js";
import { attendance } from "../../../db/schema/attendance.js";
import { batchAssignments, batchAssignmentCompletions } from "../../../db/schema/batch-assignments.js";
import { batchStudents } from "../../../db/schema/batches.js";
import { students } from "../../../db/schema/students.js";
import { tests, testMarks } from "../../../db/schema/tests.js";
import { users } from "../../../db/schema/users.js";
import { studentLeaderboardStats } from "../../../db/schema/leaderboard.js";

export async function findTopLeaderboard(batchId, limit = 5) {
  return db.select({
    studentId: studentLeaderboardStats.studentId,
    name: users.name,
    attendanceScore: studentLeaderboardStats.attendanceScore,
    testScore: studentLeaderboardStats.testScore,
    assignmentScore: studentLeaderboardStats.assignmentScore,
    compositeScore: studentLeaderboardStats.compositeScore,
    rank: studentLeaderboardStats.rank,
  })
  .from(studentLeaderboardStats)
  .innerJoin(students, eq(studentLeaderboardStats.studentId, students.id))
  .innerJoin(users, eq(students.userId, users.id))
  .where(eq(studentLeaderboardStats.batchId, batchId))
  .orderBy(studentLeaderboardStats.rank)
  .limit(limit);
}

export async function findStudentRank(studentId, batchId) {
  const result = await db.select({ rank: studentLeaderboardStats.rank, compositeScore: studentLeaderboardStats.compositeScore })
    .from(studentLeaderboardStats)
    .where(and(
      eq(studentLeaderboardStats.studentId, studentId),
      eq(studentLeaderboardStats.batchId, batchId)
    ))
    .limit(1);
  return result[0] || null;
}

export async function upsertLeaderboardBatch(batchId, entries, allStudents) {
  if (entries.length === 0) {
    await db.delete(studentLeaderboardStats).where(eq(studentLeaderboardStats.batchId, batchId));
    return;
  }

  const now = new Date();
  const validStudentIds = new Set(allStudents.map((s) => s.studentId));

  await db.transaction(async (tx) => {
    const entriesToUpsert = entries.filter((e) => validStudentIds.has(e.studentId));

    if (entriesToUpsert.length > 0) {
      await tx.insert(studentLeaderboardStats)
        .values(
          entriesToUpsert.map((e) => ({
            studentId: e.studentId,
            batchId,
            attendanceScore: String(e.attendanceScore),
            testScore: String(e.testScore),
            assignmentScore: String(e.assignmentScore),
            compositeScore: String(e.compositeScore),
            rank: e.rank,
            updatedAt: now,
          }))
        )
        .onConflictDoUpdate({
          target: [studentLeaderboardStats.studentId, studentLeaderboardStats.batchId],
          set: {
            attendanceScore: sql`EXCLUDED.attendance_score`,
            testScore: sql`EXCLUDED.test_score`,
            assignmentScore: sql`EXCLUDED.assignment_score`,
            compositeScore: sql`EXCLUDED.composite_score`,
            rank: sql`EXCLUDED.rank`,
            updatedAt: sql`EXCLUDED.updated_at`,
          },
        });
    }

    const upsertedIds = new Set(entriesToUpsert.map((e) => e.studentId));
    if (upsertedIds.size > 0) {
      await tx.delete(studentLeaderboardStats).where(
        and(
          eq(studentLeaderboardStats.batchId, batchId),
          sql`${studentLeaderboardStats.studentId} NOT IN (${sql.join([...upsertedIds].map((id) => sql`${id}`), sql`, `)})`
        )
      );
    } else {
      await tx.delete(studentLeaderboardStats).where(eq(studentLeaderboardStats.batchId, batchId));
    }
  });
}

export async function clearLeaderboardBatch(batchId) {
  await db.delete(studentLeaderboardStats).where(eq(studentLeaderboardStats.batchId, batchId));
}

export async function findBatchLeaderboardData(batchId) {
  return db.select({
    studentId: batchStudents.studentId,
    studentName: users.name,
  })
  .from(batchStudents)
  .innerJoin(students, eq(batchStudents.studentId, students.id))
  .innerJoin(users, eq(students.userId, users.id))
  .where(eq(batchStudents.batchId, batchId));
}

export async function findBatchTestScoresForLeaderboard(batchId) {
  // Get total max marks across all tests for this batch
  const maxRows = await db.execute(sql`
    SELECT COALESCE(SUM(max_marks), 0)::int as total_max
    FROM tests
    WHERE batch_id = ${batchId} AND max_marks > 0
  `);
  const totalMaxMarks = maxRows.rows[0]?.total_max || 0;

  // Get aggregated marks per student
  const studentRows = await db.execute(sql`
    SELECT 
      tm.student_id,
      SUM(tm.marks_obtained)::int as total_obtained
    FROM test_marks tm
    JOIN tests t ON tm.test_id = t.id
    WHERE t.batch_id = ${batchId}
    GROUP BY tm.student_id
  `);

  const byStudent = new Map(
    studentRows.rows.map((r) => [r.student_id, r.total_obtained])
  );

  return { byStudent, totalMaxMarks };
}

export async function findBatchAttendanceForLeaderboard(batchId, instituteId) {
  const rows = await db.select({
    studentId: attendance.studentId,
    total: sql`count(*)`.mapWith(Number),
    present: sql`count(*) filter (where ${attendance.status} in ('PRESENT','LATE','HALF_DAY'))`.mapWith(Number),
  })
  .from(attendance)
  .where(and(eq(attendance.batchId, batchId), eq(attendance.instituteId, instituteId)))
  .groupBy(attendance.studentId);

  return new Map(rows.map((r) => [r.studentId, { total: r.total, present: r.present }]));
}

export async function findBatchAssignmentsForLeaderboard(batchId) {
  const rows = await db.select({
    studentId: batchAssignmentCompletions.studentId,
    completed: sql`count(*) filter (where ${batchAssignmentCompletions.isDone} = true)`.mapWith(Number),
    total: sql`count(*)`.mapWith(Number),
  })
  .from(batchAssignmentCompletions)
  .innerJoin(batchAssignments, eq(batchAssignmentCompletions.assignmentId, batchAssignments.id))
  .where(eq(batchAssignments.batchId, batchId))
  .groupBy(batchAssignmentCompletions.studentId);

  const totalAssignments = rows.length > 0 ? rows[0].total : 0;
  const byStudent = new Map(rows.map((r) => [r.studentId, { completed: r.completed, total: r.total }]));

  return { byStudent, totalAssignments };
}
