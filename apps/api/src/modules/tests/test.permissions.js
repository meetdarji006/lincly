import { ForbiddenError, ValidationError } from "../../lib/errors.js";
import { isOwnerRole, isStudentRole, isTeacherRole } from "../../lib/roles.js";
import { findBatchSubjectByName, findTeacherByUserId } from "./test.repository.js";

export async function assertCanManageTestForSubject(user, batchId, subjectName) {
  if (isStudentRole(user.role)) throw new ForbiddenError("Students cannot manage tests");
  if (isOwnerRole(user.role)) return;
  if (!isTeacherRole(user.role)) throw new ForbiddenError("Not allowed");

  const teacher = await findTeacherByUserId(user.id);
  if (!teacher) throw new ForbiddenError("Teacher profile not found");

  const subject = await findBatchSubjectByName(batchId, subjectName);
  if (!subject) throw new ValidationError("This subject is not assigned to the batch");
  if (subject.teacherId !== teacher.id) {
    throw new ForbiddenError("You can only manage tests for subjects you teach in this batch");
  }
}
