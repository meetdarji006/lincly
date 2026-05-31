import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "../../../db/index.js";
import { students } from "../../../db/schema/students.js";

export async function findStudentUserIds(studentIds, instituteId) {
  if (studentIds.length === 0) return {};
  const rows = await db.select({ studentId: students.id, userId: students.userId })
    .from(students)
    .where(and(inArray(students.id, studentIds), eq(students.instituteId, instituteId)));
  return Object.fromEntries(rows.map(r => [r.studentId, r.userId]));
}

export async function checkTeacherStudentSharedBatch(teacherUserId, studentId) {
  const result = await db.execute(sql`
    SELECT 1
    FROM batch_teachers bt
    JOIN batch_students bs ON bt.batch_id = bs.batch_id
    WHERE bt.teacher_id = (SELECT id FROM teachers WHERE user_id = ${teacherUserId})
      AND bs.student_id = ${studentId}
    LIMIT 1
  `);
  return result.rows?.length > 0 || result?.length > 0;
}
