import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "../../../db/index.js";
import { attendance } from "../../../db/schema/attendance.js";
import { batchAssignments, batchAssignmentCompletions } from "../../../db/schema/batch-assignments.js";
import { batches, batchStudents } from "../../../db/schema/batches.js";
import { students } from "../../../db/schema/students.js";
import { tests, testMarks } from "../../../db/schema/tests.js";
import { users } from "../../../db/schema/users.js";

export async function findStudentByUserId(userId, instituteId) {
  return db.select({
    id: students.id,
    userId: students.userId,
    instituteId: students.instituteId,
    phone: students.phone,
    parentName: students.parentName,
    parentPhone: students.parentPhone,
    standard: students.standard,
    isActive: students.isActive,
  })
  .from(students)
  .where(and(eq(students.userId, userId), eq(students.instituteId, instituteId)));
}

export async function findStudentBatchesByUserId(userId, instituteId) {
  return db.select({ batchId: batchStudents.batchId, batchName: batches.name })
    .from(students)
    .innerJoin(batchStudents, eq(batchStudents.studentId, students.id))
    .innerJoin(batches, eq(batchStudents.batchId, batches.id))
    .where(and(eq(students.userId, userId), eq(students.instituteId, instituteId)));
}

export async function findRecentAttendance(studentId, instituteId, days = 90) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);
  const cutoffStr = cutoffDate.toISOString().split("T")[0];

  return db.select({ id: attendance.id, date: attendance.date, status: attendance.status })
    .from(attendance)
    .where(and(
      eq(attendance.studentId, studentId),
      eq(attendance.instituteId, instituteId),
      gte(attendance.date, cutoffStr)
    ))
    .orderBy(desc(attendance.date));
}

export async function findRecentAttendanceForLedger(studentId, instituteId, days = 7) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);
  const cutoffStr = cutoffDate.toISOString().split("T")[0];

  return db.select({ id: attendance.id, date: attendance.date, status: attendance.status })
    .from(attendance)
    .where(and(
      eq(attendance.studentId, studentId),
      eq(attendance.instituteId, instituteId),
      gte(attendance.date, cutoffStr)
    ))
    .orderBy(desc(attendance.date))
    .limit(10);
}

export async function findAttendanceStats(studentId, instituteId) {
  const now = new Date();
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthStart = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, "0")}-01`;

  const rows = await db.select({
    monthKey: sql`to_char(${attendance.date}, 'YYYY-MM')`,
    total: sql`count(*)`.mapWith(Number),
    present: sql`count(*) filter (where upper(${attendance.status}) = 'PRESENT')`.mapWith(Number),
    absent: sql`count(*) filter (where upper(${attendance.status}) = 'ABSENT')`.mapWith(Number),
  })
  .from(attendance)
  .where(and(
    eq(attendance.studentId, studentId),
    eq(attendance.instituteId, instituteId),
    gte(attendance.date, prevMonthStart)
  ))
  .groupBy(sql`to_char(${attendance.date}, 'YYYY-MM')`);

  const statsMap = {};
  for (const row of rows) {
    statsMap[row.monthKey] = {
      stats: {
        TOTAL: row.total,
        PRESENT: row.present,
        ABSENT: row.absent,
      },
    };
  }

  return statsMap;
}

export async function findMonthlyAttendance(studentId, instituteId, monthKey) {
  const [year, month] = monthKey.split("-").map(Number);
  const startDate = new Date(year, month - 1, 1).toISOString().split("T")[0];
  const endDate = new Date(year, month, 0).toISOString().split("T")[0];

  const rows = await db.select({ date: attendance.date, status: attendance.status })
    .from(attendance)
    .where(and(
      eq(attendance.studentId, studentId),
      eq(attendance.instituteId, instituteId),
      gte(attendance.date, startDate),
      sql`${attendance.date} <= ${endDate}`
    ))
    .orderBy(desc(attendance.date));

  const stats = { TOTAL: 0, PRESENT: 0, ABSENT: 0 };
  const records = [];

  for (const row of rows) {
    records.push({ date: row.date, status: row.status });
    stats.TOTAL += 1;
    const status = (row.status || "").toUpperCase();
    if (status === "PRESENT") stats.PRESENT += 1;
    else if (status === "ABSENT") stats.ABSENT += 1;
  }

  return { stats, records };
}

export async function findRecentStudentTests(studentId, limit = 3) {
  return db.select({
    testId: tests.id,
    subject: tests.subjectName,
    title: tests.title,
    date: tests.date,
    maxMarks: tests.maxMarks,
    score: testMarks.marksObtained,
  })
  .from(testMarks)
  .innerJoin(tests, eq(testMarks.testId, tests.id))
  .where(eq(testMarks.studentId, studentId))
  .orderBy(desc(tests.date))
  .limit(limit);
}

export async function findStudentTestMarks(studentId) {
  return db.select({
    testId: tests.id,
    subject: tests.subjectName,
    title: tests.title,
    date: tests.date,
    maxMarks: tests.maxMarks,
    score: testMarks.marksObtained,
  })
  .from(testMarks)
  .innerJoin(tests, eq(testMarks.testId, tests.id))
  .where(eq(testMarks.studentId, studentId))
  .orderBy(desc(tests.date));
}

export async function findStudentWithUser(studentId, instituteId) {
  return db.select({
    id: students.id,
    userId: students.userId,
    phone: students.phone,
    parentName: students.parentName,
    parentPhone: students.parentPhone,
    standard: students.standard,
    name: users.name,
    email: users.email,
  })
  .from(students)
  .innerJoin(users, eq(students.userId, users.id))
  .where(and(eq(students.id, studentId), eq(students.instituteId, instituteId)));
}

export async function findStudentBatches(studentId, instituteId) {
  return db.select({ batchId: batchStudents.batchId, batchName: batches.name })
    .from(batchStudents)
    .innerJoin(batches, eq(batchStudents.batchId, batches.id))
    .where(and(eq(batchStudents.studentId, studentId), eq(batches.instituteId, instituteId)));
}

// Fix #4: Push aggregation to SQL — returns per-batch totals instead of raw rows.
// Eliminates scanning all attendance records (potentially 700+) into JS memory.
export async function findStudentAttendanceSummaryByBatch(studentId, instituteId) {
  const rows = await db.select({
    batchId: attendance.batchId,
    total: sql`count(*)`.mapWith(Number),
    present: sql`count(*) filter (where upper(${attendance.status}) in ('PRESENT','LATE','HALF_DAY'))`.mapWith(Number),
  })
  .from(attendance)
  .where(and(eq(attendance.studentId, studentId), eq(attendance.instituteId, instituteId)))
  .groupBy(attendance.batchId);
  return rows;
}

export async function findStudentTests(studentId) {
  return db.select({
    testId: tests.id,
    title: tests.title,
    subject: tests.subjectName,
    date: tests.date,
    maxMarks: tests.maxMarks,
    batchId: tests.batchId,
    score: testMarks.marksObtained,
  })
  .from(testMarks)
  .innerJoin(tests, eq(testMarks.testId, tests.id))
  .where(eq(testMarks.studentId, studentId))
  .orderBy(desc(tests.date));
}

export async function countTestsForStudentBatches(studentId) {
  const batchSubquery = db.select({ batchId: batchStudents.batchId })
    .from(batchStudents)
    .where(eq(batchStudents.studentId, studentId));
    
  return db.select({ count: sql`count(*)`.mapWith(Number) })
    .from(tests)
    .where(inArray(tests.batchId, batchSubquery));
}

export async function findStudentAssignmentSummaryByBatch(studentId) {
  const batchSubquery = db.select({ batchId: batchStudents.batchId })
    .from(batchStudents)
    .where(eq(batchStudents.studentId, studentId));

  return db.select({
    batchId: batchAssignments.batchId,
    total: sql`count(*)`.mapWith(Number),
    completed: sql`count(DISTINCT CASE WHEN ${batchAssignmentCompletions.isDone} = true THEN ${batchAssignmentCompletions.id} END)`.mapWith(Number)
  })
  .from(batchAssignments)
  .leftJoin(batchAssignmentCompletions, and(
    eq(batchAssignmentCompletions.assignmentId, batchAssignments.id),
    eq(batchAssignmentCompletions.studentId, studentId)
  ))
  .where(inArray(batchAssignments.batchId, batchSubquery))
  .groupBy(batchAssignments.batchId);
}
