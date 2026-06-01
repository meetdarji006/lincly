import { and, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { batches, batchStudents } from "../../db/schema/batches.js";
import { students } from "../../db/schema/students.js";
import { users } from "../../db/schema/users.js";
import { ROLES } from "@lincly/shared";

export async function findUserByEmail(email) {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return user || null;
}

export async function createStudentProfile({ instituteId, userData, studentData, passwordHash }) {
  return db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({
        instituteId,
        email: userData.email,
        passwordHash,
        name: userData.name,
        role: ROLES.STUDENT,
        isVerified: true,
        // Fix #3: honour explicit isActive override (e.g. false for pending self-join students)
        ...(userData.isActive !== undefined && { isActive: userData.isActive }),
      })
      .returning();

    const [student] = await tx
      .insert(students)
      .values({ instituteId, userId: user.id, ...studentData })
      .returning();

    return { user, student };
  });
}

export async function findStudentByInstitute(studentId, instituteId) {
  const [student] = await db
    .select()
    .from(students)
    .where(and(eq(students.id, studentId), eq(students.instituteId, instituteId)));
  return student || null;
}

export async function findStudentWithUserByInstitute(studentId, instituteId) {
  const [row] = await db
    .select({
      id: students.id,
      userId: students.userId,
      instituteId: students.instituteId,
      approvalStatus: students.approvalStatus,
      name: users.name,
      email: users.email,
    })
    .from(students)
    .innerJoin(users, eq(students.userId, users.id))
    .where(and(eq(students.id, studentId), eq(students.instituteId, instituteId)));
  return row || null;
}


export async function updateStudentAndUser({ studentId, userId, userUpdates, studentUpdates }) {
  await db.transaction(async (tx) => {
    if (Object.keys(userUpdates).length > 0) {
      await tx.update(users).set({ ...userUpdates, updatedAt: new Date() }).where(eq(users.id, userId));
    }
    if (Object.keys(studentUpdates).length > 0) {
      await tx.update(students).set({ ...studentUpdates, updatedAt: new Date() }).where(eq(students.id, studentId));
    }
  });
}

function buildStudentWhere(instituteId, search) {
  const base = and(eq(students.instituteId, instituteId), eq(students.approvalStatus, "approved"));
  if (!search) return base;

  return and(
    base,
    or(ilike(users.name, `%${search}%`), ilike(users.email, `%${search}%`), ilike(students.standard, `%${search}%`))
  );
}

export async function countStudents({ instituteId, search, teacherId }) {
  const conditions = [buildStudentWhere(instituteId, search)];
  if (teacherId) {
    conditions.push(sql`
      EXISTS (
        SELECT 1 FROM batch_students bs
        JOIN batch_teachers bt ON bs.batch_id = bt.batch_id
        WHERE bs.student_id = ${students.id}
          AND bt.teacher_id = (SELECT id FROM teachers WHERE user_id = ${teacherId})
      )
    `);
  }

  const [{ total }] = await db
    .select({ total: sql`count(*)`.mapWith(Number) })
    .from(students)
    .innerJoin(users, eq(students.userId, users.id))
    .where(and(...conditions));
  return Number(total);
}

export async function listStudentsPage({ instituteId, search, limit, offset }) {
  return db
    .select({
      id: students.id,
      instituteId: students.instituteId,
      userId: students.userId,
      phone: students.phone,
      parentName: students.parentName,
      parentPhone: students.parentPhone,
      standard: students.standard,
      name: users.name,
      email: users.email,
      isActive: users.isActive,
      createdAt: students.createdAt,
    })
    .from(students)
    .innerJoin(users, eq(students.userId, users.id))
    .where(buildStudentWhere(instituteId, search))
    .orderBy(users.name)
    .limit(limit)
    .offset(offset);
}

export async function listStudentsWithBatches({
  instituteId,
  search,
  limit,
  offset,
  teacherId,
  cursorName,
  cursorId,
  useKeyset,
}) {
  // Fix #5: add AND s.approval_status = 'approved' so pending self-join students
  // never appear in the main active students list.
  const rows = await db.execute(sql`
    WITH page AS (
      SELECT
        s.id, s.institute_id, s.user_id, s.phone, s.parent_name, s.parent_phone,
        s.standard, s.created_at,
        u.name, u.email, u.is_active,
        (
          SELECT COALESCE(jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name)), '[]'::jsonb)
          FROM batch_students bs
          JOIN batches b ON bs.batch_id = b.id
          WHERE bs.student_id = s.id
        ) as batches
      FROM students s
      INNER JOIN users u ON u.id = s.user_id
      WHERE s.institute_id = ${instituteId}
        AND s.approval_status = 'approved'
        ${search ? sql`AND (u.name ILIKE ${'%' + search + '%'} OR u.email ILIKE ${'%' + search + '%'} OR s.standard ILIKE ${'%' + search + '%'})` : sql``}
        ${teacherId ? sql`AND EXISTS (
          SELECT 1 FROM batch_students bs2
          JOIN batch_teachers bt ON bs2.batch_id = bt.batch_id
          WHERE bs2.student_id = s.id
            AND bt.teacher_id = (SELECT id FROM teachers WHERE user_id = ${teacherId})
        )` : sql``}
        ${useKeyset ? sql`AND (u.name, s.id) > (${cursorName}, ${cursorId})` : sql``}
      ORDER BY u.name, s.id
      LIMIT ${limit}
      ${useKeyset ? sql`` : sql`OFFSET ${offset}`}
    )
    SELECT * FROM page p
  `);

  return rows.rows.map((r) => ({
    id: r.id,
    instituteId: r.institute_id,
    userId: r.user_id,
    phone: r.phone,
    parentName: r.parent_name,
    parentPhone: r.parent_phone,
    standard: r.standard,
    name: r.name,
    email: r.email,
    isActive: r.is_active,
    createdAt: r.created_at,
    batches: r.batches || [],
  }));
}

export async function listBatchMembershipsForStudents(instituteId, studentIds) {
  if (studentIds.length === 0) return [];
  return db
    .select({
      studentId: batchStudents.studentId,
      batchId: batches.id,
      batchName: batches.name,
    })
    .from(batchStudents)
    .innerJoin(batches, eq(batchStudents.batchId, batches.id))
    .where(and(eq(batches.instituteId, instituteId), inArray(batchStudents.studentId, studentIds)));
}

export async function countBatchStudents(batchId, search) {
  const base = eq(batchStudents.batchId, batchId);
  const conditions = search
    ? and(
        base,
        or(ilike(users.name, `%${search}%`), ilike(users.email, `%${search}%`), ilike(students.standard, `%${search}%`))
      )
    : base;

  const [{ total }] = await db
    .select({ total: sql`count(*)`.mapWith(Number) })
    .from(batchStudents)
    .innerJoin(students, eq(batchStudents.studentId, students.id))
    .innerJoin(users, eq(students.userId, users.id))
    .where(conditions);

  return Number(total);
}

export async function listBatchStudentsPage({ batchId, search, limit, offset }) {
  const conditions = search
    ? and(
        eq(batchStudents.batchId, batchId),
        or(ilike(users.name, `%${search}%`), ilike(users.email, `%${search}%`), ilike(students.standard, `%${search}%`))
      )
    : eq(batchStudents.batchId, batchId);

  return db
    .select({
      id: students.id,
      userId: students.userId,
      phone: students.phone,
      parentName: students.parentName,
      parentPhone: students.parentPhone,
      standard: students.standard,
      name: users.name,
      email: users.email,
      isActive: users.isActive,
      createdAt: students.createdAt,
    })
    .from(batchStudents)
    .innerJoin(students, eq(batchStudents.studentId, students.id))
    .innerJoin(users, eq(students.userId, users.id))
    .where(conditions)
    .orderBy(users.name)
    .limit(limit)
    .offset(offset);
}

// Fix #4: When filtering by batchId use INNER JOIN so the batchId condition
// works as a true filter instead of silently converting the LEFT JOIN to INNER.
export async function listPendingStudents(instituteId, batchId) {
  const hasBatchFilter = batchId && batchId !== "undefined" && batchId.trim() !== "";

  const baseQuery = db
    .select({
      id: students.id,
      userId: students.userId,
      phone: students.phone,
      parentName: students.parentName,
      parentPhone: students.parentPhone,
      standard: students.standard,
      name: users.name,
      email: users.email,
      createdAt: students.createdAt,
      batchName: batches.name,
    })
    .from(students)
    .innerJoin(users, eq(students.userId, users.id));

  if (hasBatchFilter) {
    return baseQuery
      .innerJoin(batchStudents, and(eq(students.id, batchStudents.studentId), eq(batchStudents.batchId, batchId)))
      .leftJoin(batches, eq(batchStudents.batchId, batches.id))
      .where(and(eq(students.instituteId, instituteId), eq(students.approvalStatus, "pending")))
      .orderBy(students.createdAt);
  }

  return baseQuery
    .leftJoin(batchStudents, eq(students.id, batchStudents.studentId))
    .leftJoin(batches, eq(batchStudents.batchId, batches.id))
    .where(and(eq(students.instituteId, instituteId), eq(students.approvalStatus, "pending")))
    .orderBy(students.createdAt);
}

export async function approveStudent(studentId, userId) {
  await db.transaction(async (tx) => {
    await tx.update(students).set({ approvalStatus: "approved", updatedAt: new Date() }).where(eq(students.id, studentId));
    await tx.update(users).set({ isActive: true, updatedAt: new Date() }).where(eq(users.id, userId));
  });
}

export async function rejectStudent(studentId, userId) {
  await db.transaction(async (tx) => {
    await tx.delete(batchStudents).where(eq(batchStudents.studentId, studentId));
    await tx.delete(students).where(eq(students.id, studentId));
    await tx.delete(users).where(eq(users.id, userId));
  });
}

export async function deleteStudentProfile(studentId, userId) {
  await db.transaction(async (tx) => {
    await tx.delete(batchStudents).where(eq(batchStudents.studentId, studentId));
    await tx.delete(students).where(eq(students.id, studentId));
    await tx.delete(users).where(eq(users.id, userId));
  });
}
