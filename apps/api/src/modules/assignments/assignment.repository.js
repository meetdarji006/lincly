import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { batchAssignments, batchAssignmentCompletions } from "../../db/schema/batch-assignments.js";
import { batches, batchStudents, batchSubjects } from "../../db/schema/batches.js";
import { students } from "../../db/schema/students.js";
import { teachers } from "../../db/schema/teachers.js";

export async function findBatchByInstitute(batchId, instituteId) {
  const [batch] = await db
    .select({ id: batches.id })
    .from(batches)
    .where(and(eq(batches.id, batchId), eq(batches.instituteId, instituteId)));
  return batch || null;
}

export async function findTeacherByUserId(userId) {
  return db.query.teachers.findFirst({
    where: eq(teachers.userId, userId),
  });
}

export async function findStudentByUserAndInstitute(userId, instituteId) {
  const [row] = await db
    .select({ id: students.id })
    .from(students)
    .where(and(eq(students.userId, userId), eq(students.instituteId, instituteId)));
  return row || null;
}

export async function findBatchSubject(batchSubjectId, batchId) {
  const [row] = await db
    .select()
    .from(batchSubjects)
    .where(and(eq(batchSubjects.id, batchSubjectId), eq(batchSubjects.batchId, batchId)));
  return row || null;
}

export async function findAssignmentWithSubject(assignmentId, batchId, instituteId) {
  const [row] = await db
    .select({
      assignment: batchAssignments,
      subject: batchSubjects,
    })
    .from(batchAssignments)
    .innerJoin(batchSubjects, eq(batchAssignments.batchSubjectId, batchSubjects.id))
    .where(
      and(
        eq(batchAssignments.id, assignmentId),
        eq(batchAssignments.batchId, batchId),
        eq(batchAssignments.instituteId, instituteId)
      )
    );
  return row || null;
}

export async function listAssignmentsWithSubjects({ batchId, instituteId, dueDate, batchSubjectId, limit, offset }) {
  const conditions = [
    eq(batchAssignments.batchId, batchId),
    eq(batchAssignments.instituteId, instituteId),
  ];

  if (dueDate) conditions.push(eq(batchAssignments.dueDate, dueDate));
  if (batchSubjectId) conditions.push(eq(batchAssignments.batchSubjectId, batchSubjectId));

  return db
    .select({ assignment: batchAssignments, subjectName: batchSubjects.subjectName })
    .from(batchAssignments)
    .innerJoin(batchSubjects, eq(batchAssignments.batchSubjectId, batchSubjects.id))
    .where(and(...conditions))
    .orderBy(desc(batchAssignments.dueDate), desc(batchAssignments.createdAt))
    .limit(limit + 1)
    .offset(offset);
}

export async function listCompletionsByAssignmentIds(assignmentIds) {
  if (assignmentIds.length === 0) return [];
  return db
    .select()
    .from(batchAssignmentCompletions)
    .where(inArray(batchAssignmentCompletions.assignmentId, assignmentIds));
}

export async function createAssignmentRecord({ instituteId, batchId, batchSubjectId, title, description, dueDate, createdByUserId }) {
  const [created] = await db
    .insert(batchAssignments)
    .values({
      instituteId,
      batchId,
      batchSubjectId,
      title,
      description,
      dueDate,
      createdByUserId,
    })
    .returning();
  return created;
}

export async function deleteAssignmentById(assignmentId) {
  await db.delete(batchAssignments).where(eq(batchAssignments.id, assignmentId));
}

export async function findBatchStudentMembership(batchId, studentId) {
  const [membership] = await db
    .select({ id: batchStudents.id })
    .from(batchStudents)
    .where(and(eq(batchStudents.batchId, batchId), eq(batchStudents.studentId, studentId)));
  return membership || null;
}

export async function listBatchStudentIds(batchId) {
  return db
    .select({ studentId: batchStudents.studentId })
    .from(batchStudents)
    .where(eq(batchStudents.batchId, batchId));
}

export async function upsertAssignmentCompletion({ assignmentId, studentId, isDone }) {
  await db
    .insert(batchAssignmentCompletions)
    .values({ assignmentId, studentId, isDone })
    .onConflictDoUpdate({
      target: [batchAssignmentCompletions.assignmentId, batchAssignmentCompletions.studentId],
      set: {
        isDone: sql`excluded.is_done`,
        updatedAt: sql`now()`,
      },
    });
}

export async function upsertAssignmentCompletions(assignmentId, records) {
  const values = records.map((record) => ({
    assignmentId,
    studentId: record.studentId,
    isDone: record.isDone,
  }));

  await db
    .insert(batchAssignmentCompletions)
    .values(values)
    .onConflictDoUpdate({
      target: [batchAssignmentCompletions.assignmentId, batchAssignmentCompletions.studentId],
      set: {
        isDone: sql`excluded.is_done`,
        updatedAt: sql`now()`,
      },
    });
}
