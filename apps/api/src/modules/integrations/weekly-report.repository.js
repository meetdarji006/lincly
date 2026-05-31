import { and, eq, gte, lte, sql, inArray } from "drizzle-orm";
import { db } from "../../db/index.js";
import {
  attendance,
  batches,
  batchStudents,
  institutes,
  students,
  users,
  tests,
  testMarks,
  batchAssignments,
  batchAssignmentCompletions,
} from "../../db/schema/index.js";

/**
 * Fetch all active institutes (for the weekly cron — iterates over every institute).
 */
export async function listAllActiveInstitutes() {
  return db.select({ id: institutes.id, name: institutes.name }).from(institutes);
}

/**
 * Fetch every active student enrolled in the given institute with their
 * parent contact info and batch memberships.
 *
 * Returns rows shaped as:
 *  {
 *    studentId, studentName, parentName, parentPhone,
 *    batchId, batchName
 *  }
 *
 * A student enrolled in 2 batches will appear as 2 rows (one per batch).
 */
export async function listStudentsWithParentContacts(instituteId) {
  return db
    .select({
      studentId:   students.id,
      studentName: users.name,
      parentName:  students.parentName,
      parentPhone: students.parentPhone,
      batchId:     batches.id,
      batchName:   batches.name,
    })
    .from(students)
    .innerJoin(users,         eq(students.userId,       users.id))
    .innerJoin(batchStudents, eq(batchStudents.studentId, students.id))
    .innerJoin(batches,       and(
      eq(batchStudents.batchId, batches.id),
      eq(batches.status, "active"),
    ))
    .where(
      and(
        eq(students.instituteId, instituteId),
        eq(students.isActive,    true),
      )
    );
}

/**
 * Get attendance stats for a student in a specific batch
 * between two dates (inclusive).
 *
 * Returns { total, present, absent, percentage }
 */
export async function getWeeklyAttendanceStats(studentId, batchId, startDate, endDate) {
  const rows = await db
    .select({ status: attendance.status })
    .from(attendance)
    .where(
      and(
        eq(attendance.studentId, studentId),
        eq(attendance.batchId,   batchId),
        gte(attendance.date,     startDate),
        lte(attendance.date,     endDate)
      )
    );

  const total   = rows.length;
  const present = rows.filter((r) => r.status?.toLowerCase() === "present").length;
  const absent  = total - present;
  const percentage = total > 0 ? Math.round((present / total) * 100) : null;

  return { total, present, absent, percentage };
}

/**
 * Get weekly test stats for a student in a specific batch
 * between two dates (inclusive).
 */
export async function getWeeklyTestStats(studentId, batchId, startDate, endDate) {
  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end   = new Date(`${endDate}T23:59:59.999Z`);

  const rows = await db
    .select({
      title: tests.title,
      subjectName: tests.subjectName,
      maxMarks: tests.maxMarks,
      marksObtained: testMarks.marksObtained,
    })
    .from(tests)
    .leftJoin(testMarks, and(
      eq(testMarks.testId, tests.id),
      eq(testMarks.studentId, studentId)
    ))
    .where(
      and(
        eq(tests.batchId, batchId),
        gte(tests.date, start),
        lte(tests.date, end)
      )
    );

  const total = rows.length;
  const graded = rows.filter((r) => r.marksObtained !== null).length;
  
  let avgPercentage = null;
  if (graded > 0) {
    let sumPercentage = 0;
    for (const r of rows) {
      if (r.marksObtained !== null && r.maxMarks > 0) {
        sumPercentage += (r.marksObtained / r.maxMarks) * 100;
      }
    }
    avgPercentage = Math.round(sumPercentage / graded);
  }

  return { total, graded, avgPercentage, list: rows };
}

/**
 * Get weekly assignment stats for a student in a specific batch
 * between two dates (inclusive).
 */
export async function getWeeklyAssignmentStats(studentId, batchId, startDate, endDate) {
  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end   = new Date(`${endDate}T23:59:59.999Z`);

  const rows = await db
    .select({
      isDone: batchAssignmentCompletions.isDone,
    })
    .from(batchAssignments)
    .leftJoin(batchAssignmentCompletions, and(
      eq(batchAssignmentCompletions.assignmentId, batchAssignments.id),
      eq(batchAssignmentCompletions.studentId, studentId)
    ))
    .where(
      and(
        eq(batchAssignments.batchId, batchId),
        gte(batchAssignments.createdAt, start),
        lte(batchAssignments.createdAt, end)
      )
    );

  const total = rows.length;
  const completed = rows.filter((r) => r.isDone === true).length;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : null;

  return { total, completed, percentage };
}

/**
 * Get the average attendance rate for a batch during a week (inclusive).
 */
export async function getBatchWeeklyAttendanceAvg(batchId, startDate, endDate) {
  const rows = await db
    .select({ status: attendance.status })
    .from(attendance)
    .where(
      and(
        eq(attendance.batchId, batchId),
        gte(attendance.date,     startDate),
        lte(attendance.date,     endDate)
      )
    );

  const total = rows.length;
  if (total === 0) return null;
  const present = rows.filter((r) => r.status?.toLowerCase() === "present").length;
  return Math.round((present / total) * 100);
}

/**
 * Get the average test score for a batch during a week (inclusive).
 */
export async function getBatchWeeklyTestAvg(batchId, startDate, endDate) {
  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end   = new Date(`${endDate}T23:59:59.999Z`);

  const rows = await db
    .select({
      marksObtained: testMarks.marksObtained,
      maxMarks: tests.maxMarks,
    })
    .from(tests)
    .innerJoin(testMarks, eq(testMarks.testId, tests.id))
    .where(
      and(
        eq(tests.batchId, batchId),
        gte(tests.date, start),
        lte(tests.date, end)
      )
    );

  const total = rows.length;
  const graded = rows.filter((r) => r.marksObtained !== null).length;
  if (graded === 0) return null;

  let sumPercentage = 0;
  for (const r of rows) {
    if (r.marksObtained !== null && r.maxMarks > 0) {
      sumPercentage += (r.marksObtained / r.maxMarks) * 100;
    }
  }
  return Math.round(sumPercentage / graded);
}

/**
 * Get the average assignment completion rate for a batch during a week (inclusive).
 */
export async function getBatchWeeklyAssignmentAvg(batchId, startDate, endDate) {
  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end   = new Date(`${endDate}T23:59:59.999Z`);

  const rows = await db
    .select({
      isDone: batchAssignmentCompletions.isDone,
    })
    .from(batchAssignments)
    .innerJoin(batchAssignmentCompletions, eq(batchAssignmentCompletions.assignmentId, batchAssignments.id))
    .where(
      and(
        eq(batchAssignments.batchId, batchId),
        gte(batchAssignments.createdAt, start),
        lte(batchAssignments.createdAt, end)
      )
    );

  const total = rows.length;
  if (total === 0) return null;
  const completed = rows.filter((r) => r.isDone === true).length;
  return Math.round((completed / total) * 100);
}

/**
 * Get all-time cumulative attendance stats for a student in a specific batch.
 */
export async function getOverallAttendanceStats(studentId, batchId) {
  const rows = await db
    .select({ status: attendance.status })
    .from(attendance)
    .where(
      and(
        eq(attendance.studentId, studentId),
        eq(attendance.batchId,   batchId)
      )
    );

  const total = rows.length;
  const present = rows.filter((r) => r.status?.toLowerCase() === "present").length;
  const percentage = total > 0 ? Math.round((present / total) * 100) : null;
  return { total, present, percentage };
}

/**
 * Get all-time cumulative test stats for a student in a specific batch.
 */
export async function getOverallTestStats(studentId, batchId) {
  const rows = await db
    .select({
      marksObtained: testMarks.marksObtained,
      maxMarks: tests.maxMarks,
    })
    .from(tests)
    .leftJoin(testMarks, and(
      eq(testMarks.testId, tests.id),
      eq(testMarks.studentId, studentId)
    ))
    .where(
      eq(tests.batchId, batchId)
    );

  const total = rows.length;
  const graded = rows.filter((r) => r.marksObtained !== null).length;
  
  let avgPercentage = null;
  if (graded > 0) {
    let sumPercentage = 0;
    for (const r of rows) {
      if (r.marksObtained !== null && r.maxMarks > 0) {
        sumPercentage += (r.marksObtained / r.maxMarks) * 100;
      }
    }
    avgPercentage = Math.round(sumPercentage / graded);
  }

  return { total, graded, avgPercentage };
}

/**
 * Get all-time cumulative assignment stats for a student in a specific batch.
 */
export async function getOverallAssignmentStats(studentId, batchId) {
  const rows = await db
    .select({
      isDone: batchAssignmentCompletions.isDone,
    })
    .from(batchAssignments)
    .leftJoin(batchAssignmentCompletions, and(
      eq(batchAssignmentCompletions.assignmentId, batchAssignments.id),
      eq(batchAssignmentCompletions.studentId, studentId)
    ))
    .where(
      eq(batchAssignments.batchId, batchId)
    );

  const total = rows.length;
  const completed = rows.filter((r) => r.isDone === true).length;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : null;

  return { total, completed, percentage };
}



