import { ForbiddenError } from "../../lib/errors.js";
import { isOwnerRole, isStudentRole, isTeacherRole } from "../../lib/roles.js";
import { findTeacherByUserId } from "./assignment.repository.js";

export async function assertCanManageSubject(user, subjectTeacherId) {
  if (isStudentRole(user.role)) {
    throw new ForbiddenError("Students cannot modify assignments");
  }

  if (isOwnerRole(user.role)) {
    return;
  }

  if (!isTeacherRole(user.role)) {
    throw new ForbiddenError("Not allowed");
  }

  const teacher = await findTeacherByUserId(user.id);
  if (!teacher) throw new ForbiddenError("Teacher profile not found");

  if (teacher.id !== subjectTeacherId) {
    throw new ForbiddenError("You can only manage assignments for subjects you teach");
  }
}
