import { and, eq, inArray } from "drizzle-orm";
import { db } from "../../db/index.js";
import { batches, batchStudents, batchSubjects, batchTeachers } from "../../db/schema/batches.js";
import { students } from "../../db/schema/students.js";
import { teachers } from "../../db/schema/teachers.js";
import { users } from "../../db/schema/users.js";
import { ROLES } from "@lincly/shared";

export async function createBatchRecord({ instituteId, name, standard, status, schedule, feeType, baseFee }) {
  const [batch] = await db
    .insert(batches)
    .values({
      instituteId,
      name,
      standard,
      status: status || "active",
      schedule,
      feeType: feeType || "monthly",
      baseFee: baseFee || 0,
    })
    .returning();
  return batch;
}

export async function updateBatchRecord(batchId, data) {
  const [batch] = await db
    .update(batches)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(batches.id, batchId))
    .returning();
  return batch;
}

export async function findBatchByInstitute(batchId, instituteId) {
  const [batch] = await db
    .select()
    .from(batches)
    .where(and(eq(batches.id, batchId), eq(batches.instituteId, instituteId)));
  return batch || null;
}

export async function listBatchesByInstitute(instituteId) {
  return db.select().from(batches).where(eq(batches.instituteId, instituteId));
}

export async function findTeacherByUserId(userId) {
  return db.query.teachers.findFirst({ where: eq(teachers.userId, userId) });
}

export async function listTeacherBatchIds(teacherId) {
  return db.select({ batchId: batchTeachers.batchId }).from(batchTeachers).where(eq(batchTeachers.teacherId, teacherId));
}

export async function listBatchesByIds(instituteId, batchIds) {
  if (batchIds.length === 0) return [];
  return db.select().from(batches).where(and(eq(batches.instituteId, instituteId), inArray(batches.id, batchIds)));
}

export async function listBatchStudents(batchId) {
  return db
    .select({
      id: students.id,
      name: users.name,
      email: users.email,
      phone: students.phone,
      standard: students.standard,
      parentName: students.parentName,
      parentPhone: students.parentPhone,
      joinedAt: batchStudents.joinedAt,
    })
    .from(batchStudents)
    .innerJoin(students, eq(batchStudents.studentId, students.id))
    .innerJoin(users, eq(students.userId, users.id))
    .where(and(eq(batchStudents.batchId, batchId), eq(students.approvalStatus, "approved")));
}

export async function listBatchTeachers(batchId) {
  return db
    .select({
      id: teachers.id,
      name: users.name,
      email: users.email,
      phone: teachers.phone,
      joinedAt: batchTeachers.joinedAt,
    })
    .from(batchTeachers)
    .innerJoin(teachers, eq(batchTeachers.teacherId, teachers.id))
    .innerJoin(users, eq(teachers.userId, users.id))
    .where(eq(batchTeachers.batchId, batchId));
}

export async function listBatchSubjects(batchId) {
  return db
    .select({
      id: batchSubjects.id,
      subjectName: batchSubjects.subjectName,
      assignedAt: batchSubjects.assignedAt,
      teacher: {
        id: teachers.id,
        name: users.name,
        email: users.email,
        phone: teachers.phone,
      },
    })
    .from(batchSubjects)
    .innerJoin(teachers, eq(batchSubjects.teacherId, teachers.id))
    .innerJoin(users, eq(teachers.userId, users.id))
    .where(eq(batchSubjects.batchId, batchId));
}

export async function listValidStudentIds(studentIds, instituteId) {
  return db
    .select({ id: students.id })
    .from(students)
    .where(and(inArray(students.id, studentIds), eq(students.instituteId, instituteId)));
}

export async function listValidTeacherIds(teacherIds, instituteId) {
  return db
    .select({ id: teachers.id })
    .from(teachers)
    .where(and(inArray(teachers.id, teacherIds), eq(teachers.instituteId, instituteId)));
}

export async function assignStudentsToBatch(batchId, studentIds) {
  if (studentIds.length === 0) return;
  await db
    .insert(batchStudents)
    .values(studentIds.map((studentId) => ({ batchId, studentId })))
    .onConflictDoNothing({ target: [batchStudents.batchId, batchStudents.studentId] });
}

export async function assignTeachersToBatch(batchId, teacherIds) {
  if (teacherIds.length === 0) return;
  await db
    .insert(batchTeachers)
    .values(teacherIds.map((teacherId) => ({ batchId, teacherId })))
    .onConflictDoNothing({ target: [batchTeachers.batchId, batchTeachers.teacherId] });
}

export async function removeStudent(batchId, studentId) {
  await db.delete(batchStudents).where(and(eq(batchStudents.batchId, batchId), eq(batchStudents.studentId, studentId)));
}

export async function removeTeacher(batchId, teacherId) {
  await db.delete(batchTeachers).where(and(eq(batchTeachers.batchId, batchId), eq(batchTeachers.teacherId, teacherId)));
}

export async function findUserByEmail(email) {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return user || null;
}

export async function createStudentAndAssign({ instituteId, batchId, userData, studentData, passwordHash }) {
  return db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({ instituteId, email: userData.email, passwordHash, name: userData.name, role: ROLES.STUDENT, isVerified: true })
      .returning();

    const [student] = await tx
      .insert(students)
      .values({ instituteId, userId: user.id, ...studentData })
      .returning();

    await tx.insert(batchStudents).values({ batchId, studentId: student.id }).onConflictDoNothing();
    return { user, student };
  });
}

export async function createTeacherAndAssign({ instituteId, batchId, userData, teacherData, passwordHash }) {
  return db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({ instituteId, email: userData.email, passwordHash, name: userData.name, role: ROLES.TEACHER, isVerified: true })
      .returning();

    const [teacher] = await tx
      .insert(teachers)
      .values({ instituteId, userId: user.id, ...teacherData })
      .returning();

    await tx.insert(batchTeachers).values({ batchId, teacherId: teacher.id }).onConflictDoNothing();
    return { user, teacher };
  });
}

export async function assignSubjectToBatch({ batchId, subjectName, teacherId }) {
  await db.transaction(async (tx) => {
    await tx
      .insert(batchSubjects)
      .values({ batchId, subjectName, teacherId })
      .onConflictDoUpdate({
        target: [batchSubjects.batchId, batchSubjects.subjectName],
        set: { teacherId },
      });

    await tx
      .insert(batchTeachers)
      .values({ batchId, teacherId })
      .onConflictDoNothing({ target: [batchTeachers.batchId, batchTeachers.teacherId] });
  });
}

export async function removeSubject(batchId, subjectId) {
  await db.delete(batchSubjects).where(and(eq(batchSubjects.batchId, batchId), eq(batchSubjects.id, subjectId)));
}

export async function updateBatchSubject({ batchId, subjectId, subjectName, teacherId }) {
  await db.transaction(async (tx) => {
    const updates = {};
    if (subjectName !== undefined) updates.subjectName = subjectName;
    if (teacherId !== undefined) updates.teacherId = teacherId;

    if (Object.keys(updates).length > 0) {
      await tx
        .update(batchSubjects)
        .set(updates)
        .where(and(eq(batchSubjects.batchId, batchId), eq(batchSubjects.id, subjectId)));
    }

    if (teacherId !== undefined) {
      await tx
        .insert(batchTeachers)
        .values({ batchId, teacherId })
        .onConflictDoNothing({ target: [batchTeachers.batchId, batchTeachers.teacherId] });
    }
  });
}
