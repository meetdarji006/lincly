import { ForbiddenError } from "../../lib/errors.js";
import { isOwnerRole, isTeacherRole } from "../../lib/roles.js";
import { findBatchTeacherAssignment, findTeacherByUserId } from "./material.repository.js";

export async function assertCanUploadMaterial(user, batchId) {
  if (isOwnerRole(user.role)) return;

  if (!isTeacherRole(user.role)) {
    throw new ForbiddenError("Only owners and teachers can upload materials");
  }

  const teacher = await findTeacherByUserId(user.id);
  if (!teacher) throw new ForbiddenError("Teacher profile not found");

  const assignment = await findBatchTeacherAssignment(batchId, teacher.id);
  if (!assignment) throw new ForbiddenError("You are not assigned to this batch");
}

export function assertCanDeleteMaterial(user, material) {
  const isOwner = isOwnerRole(user.role);
  const isUploader = material.uploadedByUserId === user.id;

  if (!isOwner && !isUploader) {
    throw new ForbiddenError("You are not allowed to delete this material");
  }
}
