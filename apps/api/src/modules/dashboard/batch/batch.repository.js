import { and, desc, eq, inArray, sql, gte } from "drizzle-orm";
import { db, readDb } from "../../../db/index.js";
import { attendance } from "../../../db/schema/attendance.js";
import { batchAssignments, batchAssignmentCompletions } from "../../../db/schema/batch-assignments.js";
import { batches, batchStudents, batchSubjects, batchTeachers } from "../../../db/schema/batches.js";
import { students } from "../../../db/schema/students.js";
import { teachers } from "../../../db/schema/teachers.js";
import { tests, testMarks } from "../../../db/schema/tests.js";
import { fees } from "../../../db/schema/fees.js";
import { users } from "../../../db/schema/users.js";

export async function findBatchStudents(batchId) {
  return db.select({ studentId: batchStudents.studentId, studentName: users.name })
    .from(batchStudents)
    .innerJoin(students, eq(batchStudents.studentId, students.id))
    .innerJoin(users, eq(students.userId, users.id))
    .where(eq(batchStudents.batchId, batchId));
}

export async function findBatchTests(batchId) {
  return db.select({
    id: tests.id,
    maxMarks: tests.maxMarks,
    studentId: testMarks.studentId,
    marksObtained: testMarks.marksObtained,
  })
  .from(tests)
  .leftJoin(testMarks, eq(testMarks.testId, tests.id))
  .where(eq(tests.batchId, batchId));
}

export async function findBatchAttendanceAgg(batchId, instituteId) {
  return readDb.select({
    studentId: attendance.studentId,
    total: sql`count(*)`.mapWith(Number),
    present: sql`count(*) filter (where ${attendance.status} in ('PRESENT','LATE','HALF_DAY'))`.mapWith(Number),
  })
  .from(attendance)
  .where(and(eq(attendance.batchId, batchId), eq(attendance.instituteId, instituteId)))
  .groupBy(attendance.studentId);
}

export async function findBatchAssignmentCompletions(batchId) {
  return db.select({
    studentId: batchAssignmentCompletions.studentId,
    completed: sql`count(*) filter (where ${batchAssignmentCompletions.isDone} = true)`.mapWith(Number),
    total: sql`count(*)`.mapWith(Number),
  })
  .from(batchAssignmentCompletions)
  .innerJoin(batchAssignments, eq(batchAssignmentCompletions.assignmentId, batchAssignments.id))
  .where(eq(batchAssignments.batchId, batchId))
  .groupBy(batchAssignmentCompletions.studentId);
}

export async function findBatchById(batchId, instituteId) {
  return db.select({ id: batches.id, name: batches.name, standard: batches.standard, status: batches.status })
    .from(batches)
    .where(and(eq(batches.id, batchId), eq(batches.instituteId, instituteId)));
}

export async function findBatchStudentsWithUsers(batchId) {
  return db.select({ id: students.id, name: users.name, isActive: students.isActive })
    .from(batchStudents)
    .innerJoin(students, eq(batchStudents.studentId, students.id))
    .innerJoin(users, eq(students.userId, users.id))
    // Fix #13: exclude pending self-join students from analytics/dashboard
    .where(and(eq(batchStudents.batchId, batchId), eq(students.approvalStatus, "approved")));
}

export async function findBatchSubjects(batchId) {
  return db.select({ name: batchSubjects.subjectName })
    .from(batchSubjects)
    .where(eq(batchSubjects.batchId, batchId));
}

export async function findBatchTeachers(batchId) {
  return db.select({ name: users.name })
    .from(batchTeachers)
    .innerJoin(teachers, eq(batchTeachers.teacherId, teachers.id))
    .innerJoin(users, eq(teachers.userId, users.id))
    .where(eq(batchTeachers.batchId, batchId));
}

export async function findBatchAttendance(batchId, instituteId) {
  // Add a 90-day limit to prevent fetching millions of records for old batches
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
  const ninetyDaysAgoStr = ninetyDaysAgo.toISOString().split("T")[0];

  return readDb.select({ status: attendance.status, date: attendance.date, studentId: attendance.studentId })
    .from(attendance)
    .where(and(
      eq(attendance.batchId, batchId), 
      eq(attendance.instituteId, instituteId),
      gte(attendance.date, ninetyDaysAgoStr)
    ));
}

export async function findBatchTestsById(batchId) {
  return db.select({ id: tests.id, title: tests.title, date: tests.date, maxMarks: tests.maxMarks })
    .from(tests)
    .where(eq(tests.batchId, batchId));
}

export async function findBatchFees(batchId) {
  return db.select().from(fees).where(eq(fees.batchId, batchId));
}

export async function findBatchAssignmentsById(batchId) {
  return db.select().from(batchAssignments).where(eq(batchAssignments.batchId, batchId));
}

export async function findMarksForTests(testIds) {
  return db.select({ marksObtained: testMarks.marksObtained, testId: testMarks.testId, studentId: testMarks.studentId })
    .from(testMarks)
    .where(inArray(testMarks.testId, testIds));
}

export async function findAssignmentCompletionsByIds(assignmentIds) {
  return db.select().from(batchAssignmentCompletions)
    .where(inArray(batchAssignmentCompletions.assignmentId, assignmentIds));
}

export async function refreshBatchDashboardSummary() {
  return db.execute(sql`REFRESH MATERIALIZED VIEW CONCURRENTLY batch_dashboard_summary`);
}

export async function findBatchStatsFromMaterializedView(instituteId) {
  const rows = await readDb.execute(sql`
    SELECT
      batch_id,
      batch_name,
      standard,
      total_students,
      (attendance_stats->>'overallPct')::int AS avg_attendance_percentage,
      (performance_stats->>'avgBatchScore')::int AS avg_test_score
    FROM batch_dashboard_summary
    WHERE institute_id = ${instituteId}
  `);
  return rows.rows.map((row) => ({
    batchId: row.batch_id,
    batchName: row.batch_name,
    standard: row.standard,
    totalStudents: Number(row.total_students || 0),
    avgAttendance: Math.round(Number(row.avg_attendance_percentage || 0)),
    avgTestScore: Math.round(Number(row.avg_test_score || 0)),
  }));
}

export async function findBatchStatsByIdsFromMaterializedView(batchIds) {
  if (batchIds.length === 0) return [];
  const rows = await db.execute(sql`
    SELECT 
      batch_id,
      total_students,
      (attendance_stats->>'overallPct')::int AS avg_attendance_percentage
    FROM batch_dashboard_summary
    WHERE batch_id IN (${sql.join(batchIds.map(id => sql`${id}`), sql`, `)})
  `);
  return rows.rows;
}

export async function findBatchAttendanceStats(batchId, instituteId) {
  const todayStr = new Date().toISOString().split("T")[0];
  const rows = await readDb.execute(sql`
    SELECT
      COUNT(*)::int as total,
      COUNT(*) FILTER (WHERE status IN ('PRESENT', 'LATE', 'HALF_DAY'))::int as present,
      COUNT(*) FILTER (WHERE date = ${todayStr})::int as today_total,
      COUNT(*) FILTER (WHERE date = ${todayStr} AND status IN ('PRESENT', 'LATE', 'HALF_DAY'))::int as today_present
    FROM attendance
    WHERE batch_id = ${batchId}
      AND institute_id = ${instituteId}
  `);
  const stats = rows.rows[0] || { total: 0, present: 0, today_total: 0, today_present: 0 };
  const total = Number(stats.total);
  const present = Number(stats.present);
  const todayTotal = Number(stats.today_total);
  const todayPresent = Number(stats.today_present);
  return {
    overallPct: total > 0 ? Math.round((present / total) * 100) : 0,
    todayPct: todayTotal > 0 ? Math.round((todayPresent / todayTotal) * 100) : 0,
  };
}

export async function findBatchLowAttendanceStudents(batchId) {
  const rows = await db.execute(sql`
    SELECT name, percentage FROM (
      SELECT 
        u.name,
        ROUND(
          COUNT(CASE WHEN a.status IN ('PRESENT', 'LATE', 'HALF_DAY') THEN 1 END)::numeric
          / NULLIF(COUNT(a.id), 0) * 100
        ) as percentage
      FROM batch_students bs
      JOIN students s ON bs.student_id = s.id
      JOIN users u ON s.user_id = u.id
      JOIN attendance a ON s.id = a.student_id AND a.batch_id = ${batchId}
      GROUP BY s.id, u.name
    ) sub
    WHERE percentage < 75
    ORDER BY percentage ASC
    LIMIT 20
  `);
  return rows.rows.map((r) => ({ name: r.name, percentage: Number(r.percentage) }));
}

export async function findBatchAttendanceTrend(batchId) {
  const rows = await db.execute(sql`
    WITH recent_dates AS (
      SELECT DISTINCT date 
      FROM attendance 
      WHERE batch_id = ${batchId}
      ORDER BY date DESC 
      LIMIT 7
    )
    SELECT 
      a.date::text as date_str,
      ROUND(COUNT(CASE WHEN a.status IN ('PRESENT', 'LATE', 'HALF_DAY') THEN 1 END)::numeric / COUNT(*) * 100) as percentage
    FROM attendance a
    JOIN recent_dates rd ON a.date = rd.date
    WHERE a.batch_id = ${batchId}
    GROUP BY a.date
    ORDER BY a.date ASC
  `);
  return rows.rows.map((r) => ({
    date: r.date_str,
    percentage: Number(r.percentage),
  }));
}

export async function findBatchPerformanceStats(batchId) {
  const rows = await readDb.execute(sql`
    WITH marks_with_pct AS (
      SELECT
        tm.marks_obtained,
        tm.student_id,
        t.title,
        t.date,
        t.max_marks,
        (tm.marks_obtained::numeric / NULLIF(t.max_marks, 0)) * 100 AS pct
      FROM test_marks tm
      JOIN tests t ON tm.test_id = t.id
      WHERE t.batch_id = ${batchId}
        AND tm.marks_obtained IS NOT NULL
        AND t.max_marks > 0
    ),
    overall AS (
      SELECT
        COUNT(*)::int AS cnt,
        ROUND(AVG(pct))::int AS avg_batch_score,
        ROUND(MAX(pct))::int AS highest_score,
        ROUND(MIN(pct))::int AS lowest_score,
        COUNT(*) FILTER (WHERE pct >= 40)::int AS pass_count
      FROM marks_with_pct
    )
    SELECT
      COALESCE((SELECT avg_batch_score FROM overall), 0) AS avg_batch_score,
      COALESCE((SELECT highest_score FROM overall), 0) AS highest_score,
      COALESCE((SELECT lowest_score FROM overall), 0) AS lowest_score,
      CASE WHEN (SELECT cnt FROM overall) > 0
        THEN ROUND((SELECT pass_count FROM overall)::numeric / (SELECT cnt FROM overall) * 100)::int
        ELSE 0 END AS pass_fail_pct
  `);
  const r = rows.rows[0] || {};
  return {
    avgBatchScore: Number(r.avg_batch_score ?? 0),
    highestScore: Number(r.highest_score ?? 0),
    lowestScore: Number(r.lowest_score ?? 0),
    passFailPct: Number(r.pass_fail_pct ?? 0),
  };
}

export async function findBatchTestAverages(batchId) {
  const rows = await readDb.execute(sql`
    SELECT
      t.title,
      ROUND(AVG(tm.marks_obtained::numeric / NULLIF(t.max_marks, 0) * 100))::int AS average
    FROM test_marks tm
    JOIN tests t ON tm.test_id = t.id
    WHERE t.batch_id = ${batchId}
      AND tm.marks_obtained IS NOT NULL
      AND t.max_marks > 0
    GROUP BY t.id, t.title, t.date
    ORDER BY t.date DESC
    LIMIT 5
  `);
  return rows.rows.map(r => ({ title: r.title, average: Number(r.average) }));
}

export async function findBatchTopStudents(batchId) {
  const rows = await db.execute(sql`
    SELECT
      u.name,
      ROUND(AVG(tm.marks_obtained::numeric / NULLIF(t.max_marks, 0) * 100))::int AS composite_score
    FROM test_marks tm
    JOIN tests t ON tm.test_id = t.id
    JOIN batch_students bs ON bs.student_id = tm.student_id AND bs.batch_id = ${batchId}
    JOIN students s ON tm.student_id = s.id
    JOIN users u ON s.user_id = u.id
    WHERE t.batch_id = ${batchId}
      AND tm.marks_obtained IS NOT NULL
      AND t.max_marks > 0
    GROUP BY s.id, u.name
    ORDER BY composite_score DESC
    LIMIT 5
  `);
  return rows.rows.map(r => ({ name: r.name, compositeScore: Number(r.composite_score) }));
}

export async function findBatchCompletionStats(batchId) {
  const rows = await db.execute(sql`
    SELECT
      COUNT(*) FILTER (WHERE bac.is_done = true)::int AS total_done
    FROM batch_assignment_completions bac
    JOIN batch_assignments ba ON bac.assignment_id = ba.id
    WHERE ba.batch_id = ${batchId}
  `);
  const r = rows.rows[0] || { total_done: 0 };
  return { totalDone: Number(r.total_done) };
}

export async function findBatchDashboardSummary(batchId) {
  const rows = await readDb.execute(sql`
    SELECT * FROM batch_dashboard_summary WHERE batch_id = ${batchId}
  `);
  return rows.rows[0] || null;
}

export async function findActiveBatches(instituteId) {
  return db.select({ id: batches.id, name: batches.name, standard: batches.standard })
    .from(batches)
    .where(and(eq(batches.instituteId, instituteId), eq(batches.status, "active")));
}

export async function findAllActiveBatches() {
  return db.select({ id: batches.id, instituteId: batches.instituteId, name: batches.name })
    .from(batches)
    .where(eq(batches.status, "active"));
}

export async function findTestsByBatchIds(batchIds) {
  if (batchIds.length === 0) return [];
  return db.select({ id: tests.id, batchId: tests.batchId, maxMarks: tests.maxMarks, subjectName: tests.subjectName })
    .from(tests)
    .where(inArray(tests.batchId, batchIds));
}

export async function findMarksByTestIds(testIds) {
  return db.select({ marksObtained: testMarks.marksObtained, testId: testMarks.testId })
    .from(testMarks)
    .where(inArray(testMarks.testId, testIds));
}

export async function findAllMarksByBatchIds(batchIds) {
  return db.select({ marksObtained: testMarks.marksObtained, testId: testMarks.testId })
    .from(testMarks)
    .innerJoin(tests, eq(testMarks.testId, tests.id))
    .where(inArray(tests.batchId, batchIds));
}

export async function countStudentsByBatchIds(batchIds) {
  return db.select({ batchId: batchStudents.batchId, count: sql`count(*)`.mapWith(Number) })
    .from(batchStudents)
    .where(inArray(batchStudents.batchId, batchIds))
    .groupBy(batchStudents.batchId);
}

export async function findBatchAttendanceAggByIds(batchIds) {
  return db.select({
    batchId: attendance.batchId,
    total: sql`count(*)`.mapWith(Number),
    present: sql`count(*) filter (where upper(${attendance.status}) in ('PRESENT','LATE','HALF_DAY'))`.mapWith(Number),
  })
  .from(attendance)
  .where(inArray(attendance.batchId, batchIds))
  .groupBy(attendance.batchId);
}
