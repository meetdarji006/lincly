import { withoutPasswordHash } from "../../lib/serializers.js";

export function serializeStudentCreateResult(result) {
  return { student: { ...result.student, user: withoutPasswordHash(result.user) } };
}

export function attachBatchMemberships(students, memberships) {
  const batchMap = {};
  for (const membership of memberships) {
    if (!batchMap[membership.studentId]) batchMap[membership.studentId] = [];
    batchMap[membership.studentId].push({ id: membership.batchId, name: membership.batchName });
  }

  return students.map((student) => ({ ...student, batches: batchMap[student.id] ?? [] }));
}
