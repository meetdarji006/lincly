import { and, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { batches, batchTeachers } from "../../db/schema/batches.js";
import { teachers } from "../../db/schema/teachers.js";
import { users } from "../../db/schema/users.js";
import { ROLES } from "@lincly/shared";

export async function findUserByEmail(email) {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return user || null;
}

export async function createTeacherProfile({ instituteId, userData, teacherData, passwordHash }) {
  return db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({ instituteId, email: userData.email, passwordHash, name: userData.name, role: ROLES.TEACHER, isVerified: true })
      .returning();

    const [teacher] = await tx
      .insert(teachers)
      .values({ instituteId, userId: user.id, ...teacherData })
      .returning();

    return { user, teacher };
  });
}

export async function countTeachersByInstitute(instituteId) {
  const [{ total }] = await db
    .select({ total: sql`count(*)`.mapWith(Number) })
    .from(teachers)
    .innerJoin(users, eq(teachers.userId, users.id))
    .where(eq(teachers.instituteId, instituteId));
  return Number(total);
}

// Single query: page of teachers + their batch memberships via jsonb_agg.
export async function listTeachersWithBatches({ instituteId, limit, offset }) {
  const rows = await db.execute(sql`
    SELECT
      t.id, t.institute_id, t.user_id, t.phone, t.created_at,
      u.name, u.email, u.is_active,
      COALESCE(
        (
          SELECT jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name))
          FROM batch_teachers bt
          JOIN batches b ON bt.batch_id = b.id
          WHERE bt.teacher_id = t.id
        ),
        '[]'::jsonb
      ) AS batches
    FROM teachers t
    INNER JOIN users u ON u.id = t.user_id
    WHERE t.institute_id = ${instituteId}
    ORDER BY u.name
    LIMIT ${limit} OFFSET ${offset}
  `);

  return rows.rows.map((r) => ({
    id: r.id,
    instituteId: r.institute_id,
    userId: r.user_id,
    phone: r.phone,
    name: r.name,
    email: r.email,
    isActive: r.is_active,
    createdAt: r.created_at,
    batches: r.batches || [],
  }));
}

export async function listTeachersByInstitute(instituteId) {
  const teacherListFields = {
    id: teachers.id,
    instituteId: teachers.instituteId,
    userId: teachers.userId,
    phone: teachers.phone,
    name: users.name,
    email: users.email,
    isActive: users.isActive,
    createdAt: teachers.createdAt,
  };
  return db
    .select(teacherListFields)
    .from(teachers)
    .innerJoin(users, eq(teachers.userId, users.id))
    .where(eq(teachers.instituteId, instituteId));
}

export async function listTeacherBatchMemberships(instituteId) {
  return db
    .select({
      teacherId: batchTeachers.teacherId,
      batchId: batches.id,
      batchName: batches.name,
    })
    .from(batchTeachers)
    .innerJoin(batches, eq(batchTeachers.batchId, batches.id))
    .where(eq(batches.instituteId, instituteId));
}

export async function findTeacherByInstitute(teacherId, instituteId) {
  const [teacher] = await db
    .select()
    .from(teachers)
    .where(and(eq(teachers.id, teacherId), eq(teachers.instituteId, instituteId)));
  return teacher || null;
}

export async function updateTeacherAndUser({ teacherId, userId, userUpdates, teacherUpdates }) {
  await db.transaction(async (tx) => {
    if (Object.keys(userUpdates).length > 0) {
      await tx
        .update(users)
        .set({ ...userUpdates, updatedAt: new Date() })
        .where(eq(users.id, userId));
    }
    if (Object.keys(teacherUpdates).length > 0) {
      await tx
        .update(teachers)
        .set({ ...teacherUpdates, updatedAt: new Date() })
        .where(eq(teachers.id, teacherId));
    }
  });
}

export async function deleteTeacherProfile(teacherId, userId) {
  return db.transaction(async (tx) => {
    await tx.delete(teachers).where(eq(teachers.id, teacherId));
    await tx.delete(users).where(eq(users.id, userId));
  });
}
