import { sql } from "drizzle-orm";
import { db } from "../../db/index.js";

function rows(result) {
  return result.rows ?? result;
}

function key(studentId, batchId) {
  return `${studentId}:${batchId}`;
}

function toAttendanceMap(result) {
  const map = new Map();
  for (const r of rows(result)) {
    const total = Number(r.total ?? 0);
    const present = Number(r.present ?? 0);
    map.set(key(r.student_id, r.batch_id), {
      total,
      present,
      absent: total - present,
      percentage: total > 0 ? Math.round((present / total) * 100) : null,
    });
  }
  return map;
}

function toTestMap(result) {
  const map = new Map();
  for (const r of rows(result)) {
    map.set(key(r.student_id, r.batch_id), {
      total: Number(r.total ?? 0),
      graded: Number(r.graded ?? 0),
      avgPercentage: r.avg_percentage != null ? Number(r.avg_percentage) : null,
      list: [],
    });
  }
  return map;
}

function toAssignmentMap(result) {
  const map = new Map();
  for (const r of rows(result)) {
    const total = Number(r.total ?? 0);
    const completed = Number(r.completed ?? 0);
    map.set(key(r.student_id, r.batch_id), {
      total,
      completed,
      percentage: total > 0 ? Math.round((completed / total) * 100) : null,
    });
  }
  return map;
}

const emptyAttendance = () => ({ total: 0, present: 0, absent: 0, percentage: null });
const emptyTests = () => ({ total: 0, graded: 0, avgPercentage: null, list: [] });
const emptyAssignments = () => ({ total: 0, completed: 0, percentage: null });

/**
 * Load all weekly-report stats for an institute in 6 SQL queries (P1-04).
 * Replaces 6 queries × N student-batch pairs.
 */
export async function loadInstituteReportStats(instituteId, startDate, endDate) {
  const startTs = `${startDate}T00:00:00.000Z`;
  const endTs = `${endDate}T23:59:59.999Z`;

  const [
    attWeeklyRes,
    testWeeklyRes,
    assignWeeklyRes,
    attOverallRes,
    testOverallRes,
    assignOverallRes,
  ] = await Promise.all([
    db.execute(sql`
      SELECT a.student_id, a.batch_id,
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE lower(a.status) = 'present')::int AS present
      FROM attendance a
      INNER JOIN batches b ON b.id = a.batch_id AND b.institute_id = ${instituteId}
      WHERE a.date >= ${startDate} AND a.date <= ${endDate}
      GROUP BY a.student_id, a.batch_id
    `),
    db.execute(sql`
      SELECT tm.student_id, t.batch_id,
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE tm.marks_obtained IS NOT NULL)::int AS graded,
        ROUND(AVG(
          CASE WHEN tm.marks_obtained IS NOT NULL AND t.max_marks > 0
            THEN (tm.marks_obtained::float / t.max_marks) * 100
          END
        ))::int AS avg_percentage
      FROM tests t
      INNER JOIN batches b ON b.id = t.batch_id AND b.institute_id = ${instituteId}
      LEFT JOIN test_marks tm ON tm.test_id = t.id
      WHERE t.date >= ${startTs}::timestamptz AND t.date <= ${endTs}::timestamptz
      GROUP BY tm.student_id, t.batch_id
    `),
    db.execute(sql`
      SELECT s.id AS student_id, ba.batch_id,
        COUNT(DISTINCT ba.id)::int AS total,
        COUNT(DISTINCT ba.id) FILTER (WHERE bac.is_done = true)::int AS completed
      FROM students s
      INNER JOIN batch_students bs ON bs.student_id = s.id
      INNER JOIN batches b ON b.id = bs.batch_id AND b.institute_id = ${instituteId}
      INNER JOIN batch_assignments ba ON ba.batch_id = bs.batch_id
        AND ba.created_at >= ${startTs}::timestamptz AND ba.created_at <= ${endTs}::timestamptz
      LEFT JOIN batch_assignment_completions bac
        ON bac.assignment_id = ba.id AND bac.student_id = s.id
      WHERE s.institute_id = ${instituteId} AND s.is_active = true
      GROUP BY s.id, ba.batch_id
    `),
    db.execute(sql`
      SELECT a.student_id, a.batch_id,
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE lower(a.status) = 'present')::int AS present
      FROM attendance a
      INNER JOIN batches b ON b.id = a.batch_id AND b.institute_id = ${instituteId}
      GROUP BY a.student_id, a.batch_id
    `),
    db.execute(sql`
      SELECT tm.student_id, t.batch_id,
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE tm.marks_obtained IS NOT NULL)::int AS graded,
        ROUND(AVG(
          CASE WHEN tm.marks_obtained IS NOT NULL AND t.max_marks > 0
            THEN (tm.marks_obtained::float / t.max_marks) * 100
          END
        ))::int AS avg_percentage
      FROM tests t
      INNER JOIN batches b ON b.id = t.batch_id AND b.institute_id = ${instituteId}
      LEFT JOIN test_marks tm ON tm.test_id = t.id
      GROUP BY tm.student_id, t.batch_id
    `),
    db.execute(sql`
      SELECT s.id AS student_id, ba.batch_id,
        COUNT(DISTINCT ba.id)::int AS total,
        COUNT(DISTINCT ba.id) FILTER (WHERE bac.is_done = true)::int AS completed
      FROM students s
      INNER JOIN batch_students bs ON bs.student_id = s.id
      INNER JOIN batches b ON b.id = bs.batch_id AND b.institute_id = ${instituteId}
      INNER JOIN batch_assignments ba ON ba.batch_id = bs.batch_id
      LEFT JOIN batch_assignment_completions bac
        ON bac.assignment_id = ba.id AND bac.student_id = s.id
      WHERE s.institute_id = ${instituteId} AND s.is_active = true
      GROUP BY s.id, ba.batch_id
    `),
  ]);

  const weeklyAttendance = toAttendanceMap(attWeeklyRes);
  const weeklyTests = toTestMap(testWeeklyRes);
  const weeklyAssignments = toAssignmentMap(assignWeeklyRes);
  const overallAttendance = toAttendanceMap(attOverallRes);
  const overallTests = toTestMap(testOverallRes);
  const overallAssignments = toAssignmentMap(assignOverallRes);

  return {
    getWeeklyAttendance: (studentId, batchId) =>
      weeklyAttendance.get(key(studentId, batchId)) ?? emptyAttendance(),
    getWeeklyTests: (studentId, batchId) =>
      weeklyTests.get(key(studentId, batchId)) ?? emptyTests(),
    getWeeklyAssignments: (studentId, batchId) =>
      weeklyAssignments.get(key(studentId, batchId)) ?? emptyAssignments(),
    getOverallAttendance: (studentId, batchId) =>
      overallAttendance.get(key(studentId, batchId)) ?? emptyAttendance(),
    getOverallTests: (studentId, batchId) =>
      overallTests.get(key(studentId, batchId)) ?? emptyTests(),
    getOverallAssignments: (studentId, batchId) =>
      overallAssignments.get(key(studentId, batchId)) ?? emptyAssignments(),
  };
}
