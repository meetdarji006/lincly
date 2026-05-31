import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { batches, batchStudents, batchSubjects } from "../../db/schema/batches.js";
import { students } from "../../db/schema/students.js";
import { teachers } from "../../db/schema/teachers.js";
import { tests, testMarks } from "../../db/schema/tests.js";
import { users } from "../../db/schema/users.js";

export async function findBatchByInstitute(batchId, instituteId) {
  const [batch] = await db.select().from(batches).where(and(eq(batches.id, batchId), eq(batches.instituteId, instituteId)));
  return batch || null;
}

export async function findTeacherByUserId(userId) {
  return db.query.teachers.findFirst({ where: eq(teachers.userId, userId) });
}

export async function findBatchSubjectByName(batchId, subjectName) {
  const [subject] = await db.select().from(batchSubjects).where(and(eq(batchSubjects.batchId, batchId), eq(batchSubjects.subjectName, subjectName)));
  return subject || null;
}

export async function createTestRecord({ batchId, title, subjectName, date, maxMarks }) {
  const [test] = await db.insert(tests).values({ batchId, title, subjectName, date: new Date(date), maxMarks }).returning();
  return test;
}

export async function listTestsByBatch(batchId) {
  return db.select().from(tests).where(eq(tests.batchId, batchId)).orderBy(desc(tests.date));
}

export async function findStudentByUserId(userId) {
  const [student] = await db.select().from(students).where(eq(students.userId, userId));
  return student || null;
}

export async function listMarksByStudent(studentId) {
  return db.select().from(testMarks).where(eq(testMarks.studentId, studentId));
}

export async function findTestInBatch(testId, batchId) {
  const [test] = await db.select().from(tests).where(and(eq(tests.id, testId), eq(tests.batchId, batchId)));
  return test || null;
}

export async function listBatchStudents(batchId) {
  return db
    .select({ id: students.id, name: users.name, email: users.email })
    .from(batchStudents)
    .innerJoin(students, eq(batchStudents.studentId, students.id))
    .innerJoin(users, eq(students.userId, users.id))
    .where(eq(batchStudents.batchId, batchId));
}

export async function listMarksByTest(testId) {
  return db.select().from(testMarks).where(eq(testMarks.testId, testId));
}

export async function listBatchStudentIds(batchId) {
  return db.select({ id: batchStudents.studentId }).from(batchStudents).where(eq(batchStudents.batchId, batchId));
}

export async function listPaginatedStudentTests(studentId, batchId, { limit, offset, search, subject }) {
  const conditions = [
    eq(tests.batchId, batchId),
    eq(testMarks.studentId, studentId),
  ];

  if (search) {
    const like = `%${search}%`;
    conditions.push(
      sql`(lower(${tests.title}) LIKE ${like} OR lower(${tests.subjectName}) LIKE ${like})`
    );
  }

  if (subject) {
    conditions.push(eq(tests.subjectName, subject));
  }

  return db.select({
    id: tests.id,
    title: tests.title,
    subjectName: tests.subjectName,
    date: tests.date,
    maxMarks: tests.maxMarks,
    marksObtained: testMarks.marksObtained,
    remarks: testMarks.remarks,
  })
  .from(testMarks)
  .innerJoin(tests, eq(testMarks.testId, tests.id))
  .where(and(...conditions))
  .orderBy(desc(tests.date))
  .limit(limit + 1)
  .offset(offset);
}

export async function listStudentTestSubjects(studentId, batchId) {
  return db.select({ subjectName: tests.subjectName })
    .from(testMarks)
    .innerJoin(tests, eq(testMarks.testId, tests.id))
    .where(and(eq(tests.batchId, batchId), eq(testMarks.studentId, studentId)))
    .groupBy(tests.subjectName)
    .orderBy(tests.subjectName);
}

export async function upsertTestMarks(testId, marks) {
  if (marks.length === 0) return;
  await db
    .insert(testMarks)
    .values(marks.map((mark) => ({ testId, studentId: mark.studentId, marksObtained: mark.marksObtained, remarks: mark.remarks })))
    .onConflictDoUpdate({
      target: [testMarks.testId, testMarks.studentId],
      set: {
        marksObtained: sql`excluded.marks_obtained`,
        remarks: sql`excluded.remarks`,
        updatedAt: sql`now()`,
      },
    });
}

export async function deleteTestRecord(testId, batchId) {
  await db.delete(tests).where(and(eq(tests.id, testId), eq(tests.batchId, batchId)));
}
