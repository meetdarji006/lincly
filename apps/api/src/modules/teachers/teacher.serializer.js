import { withoutPasswordHash } from "../../lib/serializers.js";

export function serializeTeacherCreateResult(result) {
  return { teacher: { ...result.teacher, user: withoutPasswordHash(result.user) } };
}

export function attachBatchMemberships(teachers, memberships) {
  return teachers.map((teacher) => ({
    ...teacher,
    batches: memberships
      .filter((membership) => membership.teacherId === teacher.id)
      .map((membership) => ({ id: membership.batchId, name: membership.batchName })),
  }));
}
