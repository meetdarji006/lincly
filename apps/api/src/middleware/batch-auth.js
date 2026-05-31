import { db } from "../db/index.js";
import { batchTeachers, batchStudents, teachers, students, batches } from "../db/schema/index.js";
import { and, eq } from "drizzle-orm";
import { ForbiddenError, ValidationError } from "../lib/errors.js";
import { ROLES } from "@lincly/shared";
import { getProfileCached } from "../lib/profile-cache.js";

const ADMIN_ROLES = new Set([ROLES.OWNER, ROLES.SUPER_ADMIN]);

// UUID v4 regex — validate before sending to the DB.
// An invalid format causes a PostgreSQL error that leaks schema details in dev.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Middleware: verifies the authenticated user may access the batch.
 * - Owners & super admins: full access within their institute.
 * - Teachers: must be assigned in batchTeachers within their institute.
 * - Students: must be enrolled in batchStudents within their institute.
 *
 * Requires `req.params.batchId` to be present and a valid UUID.
 */
export const requireBatchAccess = async (req, _res, next) => {
  try {
    const { batchId } = req.params;

    if (!batchId) {
      throw new ForbiddenError("batchId is required");
    }

    // Reject non-UUID batchIds before they hit the DB — prevents PostgreSQL
    // "invalid input syntax for type uuid" errors leaking schema info.
    if (!UUID_RE.test(batchId)) {
      throw new ValidationError("Invalid batchId format");
    }

    // Fetch batch to verify it exists and belongs to the user's institute (cross-tenant safety)
    const batch = await getProfileCached(`batch:${batchId}`, () =>
      db.query.batches.findFirst({ where: eq(batches.id, batchId) })
    );
    if (!batch) {
      throw new ForbiddenError("Batch not found");
    }

    if (batch.instituteId !== req.user.instituteId) {
      throw new ForbiddenError("Not authorized for this batch");
    }

    if (ADMIN_ROLES.has(req.user.role)) {
      return next();
    }

    if (req.user.role === ROLES.STUDENT) {
      const student = await getProfileCached(`student:${req.user.id}`, () =>
        db.query.students.findFirst({ where: eq(students.userId, req.user.id) })
      );
      if (!student) throw new ForbiddenError("Student profile not found");

      const enrollment = await db.query.batchStudents.findFirst({
        where: and(eq(batchStudents.batchId, batchId), eq(batchStudents.studentId, student.id)),
      });
      if (!enrollment) throw new ForbiddenError("Not authorized for this batch");
      return next();
    }

    if (req.user.role === ROLES.TEACHER) {
      const teacher = await getProfileCached(`teacher:${req.user.id}`, () =>
        db.query.teachers.findFirst({ where: eq(teachers.userId, req.user.id) })
      );
      if (!teacher) throw new ForbiddenError("Teacher profile not found");

      const assignment = await db.query.batchTeachers.findFirst({
        where: and(eq(batchTeachers.batchId, batchId), eq(batchTeachers.teacherId, teacher.id)),
      });
      if (!assignment) throw new ForbiddenError("Not authorized for this batch");

      return next();
    }

    throw new ForbiddenError("Not authorized for this batch");
  } catch (err) {
    next(err);
  }
};
