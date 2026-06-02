import { randomBytes } from "crypto";
import { ROLES } from "@lincly/shared";
import { ConflictError, NotFoundError, ValidationError } from "../../lib/errors.js";
import { hashPassword } from "../../lib/password.js";
import { requireInstituteId } from "../../lib/tenant.js";
import { checkPlanLimitForInstitute } from "../payments/payment.service.js";
import { countStudents } from "../students/student.repository.js";
import { countTeachersByInstitute } from "../teachers/teacher.repository.js";
import {
  batchListCache,
  buildBatchListCacheKey,
  invalidateBatchListCacheForInstitute,
} from "./batch.cache.js";
import {
  assignStudentsToBatch,
  assignSubjectToBatch,
  assignTeachersToBatch,
  createBatchRecord,
  createStudentAndAssign,
  createTeacherAndAssign,
  findBatchByInstitute,
  findTeacherByUserId,
  findUserByEmail,
  listBatchStudents,
  listBatchSubjects,
  listBatchTeachers,
  listBatchesByIds,
  listBatchesByInstitute,
  listTeacherBatchIds,
  listValidStudentIds,
  listValidTeacherIds,
  removeStudent,
  removeSubject,
  removeTeacher,
  updateBatchRecord,
  updateBatchSubject,
} from "./batch.repository.js";
import { serializeBatchDetail, withoutPasswordHash } from "./batch.serializer.js";
import { scheduleLeaderboardRecalculation } from "../dashboard/leaderboard/leaderboard.service.js";
import {
  invalidateStudentDashboard,
  invalidateStudentDashboards,
  invalidateBatchAnalysis,
  invalidateOwnerBatchAnalysis,
  invalidateInstituteDashboards,
} from "../dashboard/dashboard.cache.js";
import { dashboardRepository } from "../dashboard/dashboard.repository.js";

async function assertBatchExists(batchId, instituteId, message = "Batch not found or unauthorized") {
  const batch = await findBatchByInstitute(batchId, instituteId);
  if (!batch) throw new NotFoundError(message);
  return batch;
}

/**
 * Generates a secure random temporary password.
 * The user must change this on first login via the password reset flow.
 * Format: 16 random hex characters — strong enough, URL-safe.
 */
function generateTemporaryPassword() {
  return randomBytes(12).toString("hex"); // 24-char hex string
}

export async function createBatch({ user, payload }) {
  const instituteId = requireInstituteId(user);
  const existingBatches = await listBatchesByInstitute(instituteId);
  await checkPlanLimitForInstitute(instituteId, { batches: existingBatches.length });

  const batch = await createBatchRecord({ instituteId, ...payload });
  invalidateBatchListCacheForInstitute(instituteId);
  invalidateOwnerBatchAnalysis(instituteId);
  return batch;
}

export async function updateBatch({ user, batchId, payload }) {
  const instituteId = requireInstituteId(user);
  await assertBatchExists(batchId, instituteId);
  const batch = await updateBatchRecord(batchId, payload);
  invalidateBatchListCacheForInstitute(instituteId);
  invalidateBatchAnalysis(batchId, instituteId);
  invalidateOwnerBatchAnalysis(instituteId);
  invalidateInstituteDashboards(instituteId);
  return batch;
}

export async function listBatches({ user }) {
  const instituteId = user.instituteId;
  if (!instituteId) return { batches: [] };
  if (user.role === ROLES.STUDENT) return { batches: [] };

  return batchListCache.getOrBuild(buildBatchListCacheKey(user), async () => {
    if (user.role === ROLES.TEACHER) {
      const teacher = await findTeacherByUserId(user.id);
      if (!teacher) return { batches: [] };
      const ids = (await listTeacherBatchIds(teacher.id)).map((row) => row.batchId);
      return { batches: await listBatchesByIds(instituteId, ids) };
    }
    return { batches: await listBatchesByInstitute(instituteId) };
  });
}

export async function getBatchDetail({ user, batchId }) {
  const batch = await assertBatchExists(batchId, user.instituteId, "Batch not found");
  const [students, teachers, subjects] = await Promise.all([
    listBatchStudents(batchId),
    listBatchTeachers(batchId),
    listBatchSubjects(batchId),
  ]);
  return serializeBatchDetail(batch, students, teachers, subjects);
}

export async function assignStudents({ user, batchId, studentIds }) {
  if (studentIds.length === 0) return "No students to assign";
  const instituteId = requireInstituteId(user);
  await assertBatchExists(batchId, instituteId);

  const valid = await listValidStudentIds(studentIds, instituteId);
  if (valid.length !== studentIds.length)
    throw new ValidationError("One or more students do not belong to this institute");

  await assignStudentsToBatch(batchId, studentIds);
  invalidateBatchListCacheForInstitute(instituteId);
  scheduleLeaderboardRecalculation(batchId, instituteId);
  const userIdMap = await dashboardRepository.findStudentUserIds(studentIds, instituteId);
  invalidateStudentDashboards(userIdMap, instituteId);
  invalidateBatchAnalysis(batchId, instituteId);
  invalidateOwnerBatchAnalysis(instituteId);
  invalidateInstituteDashboards(instituteId);
  return "Students assigned successfully";
}

export async function assignTeachers({ user, batchId, teacherIds }) {
  if (teacherIds.length === 0) return "No teachers to assign";
  const instituteId = requireInstituteId(user);
  await assertBatchExists(batchId, instituteId);

  const valid = await listValidTeacherIds(teacherIds, instituteId);
  if (valid.length !== teacherIds.length)
    throw new ValidationError("One or more teachers do not belong to this institute");

  await assignTeachersToBatch(batchId, teacherIds);
  invalidateBatchListCacheForInstitute(instituteId);
  invalidateBatchAnalysis(batchId, instituteId);
  invalidateInstituteDashboards(instituteId);
  return "Teachers assigned successfully";
}

export async function removeStudentFromBatch({ user, batchId, studentId }) {
  const instituteId = requireInstituteId(user);
  await assertBatchExists(batchId, instituteId);
  await removeStudent(batchId, studentId);
  invalidateBatchListCacheForInstitute(instituteId);
  scheduleLeaderboardRecalculation(batchId, instituteId);
  const userIdMap = await dashboardRepository.findStudentUserIds([studentId], instituteId);
  const userId = userIdMap[studentId];
  if (userId) invalidateStudentDashboard(userId, instituteId);
  invalidateBatchAnalysis(batchId, instituteId);
  invalidateOwnerBatchAnalysis(instituteId);
  invalidateInstituteDashboards(instituteId);
}

export async function removeTeacherFromBatch({ user, batchId, teacherId }) {
  const instituteId = requireInstituteId(user);
  await assertBatchExists(batchId, instituteId);
  await removeTeacher(batchId, teacherId);
  invalidateBatchListCacheForInstitute(instituteId);
  invalidateBatchAnalysis(batchId, instituteId);
  invalidateInstituteDashboards(instituteId);
}

export async function createAndAssignStudent({ user, batchId, payload }) {
  const instituteId = requireInstituteId(user);
  await assertBatchExists(batchId, instituteId, "Batch not found");

  const currentStudentCount = await countStudents({ instituteId });
  await checkPlanLimitForInstitute(instituteId, { students: currentStudentCount });

  // Check for duplicate email before attempting the transaction.
  // The unique constraint on users.email will also catch concurrent duplicates (23505).
  if (await findUserByEmail(payload.email)) {
    throw new ConflictError("Email is already registered");
  }

  // FIXED: Use a randomly generated temporary password instead of the hardcoded
  // "Student@123". The returned tempPassword should be communicated to the owner
  // so they can share it with the student, who must change it on first login.
  const tempPassword = generateTemporaryPassword();

  const result = await createStudentAndAssign({
    instituteId,
    batchId,
    userData: { name: payload.name, email: payload.email },
    passwordHash: await hashPassword(tempPassword),
    studentData: {
      phone: payload.phone,
      parentName: payload.parentName,
      parentPhone: payload.parentPhone,
      standard: payload.standard,
      address: payload.address,
      dateOfBirth: payload.dateOfBirth ? new Date(payload.dateOfBirth) : null,
    },
  });

  invalidateBatchListCacheForInstitute(instituteId);
  scheduleLeaderboardRecalculation(batchId, instituteId);
  invalidateStudentDashboard(result.student.userId, instituteId);
  invalidateBatchAnalysis(batchId, instituteId);
  invalidateOwnerBatchAnalysis(instituteId);
  invalidateInstituteDashboards(instituteId);

  return {
    ...result.student,
    user: withoutPasswordHash(result.user),
    // Return the temp password to the owner so they can share it with the student.
    // IMPORTANT: the student should be prompted to change this on first login.
    tempPassword,
  };
}

export async function createAndAssignTeacher({ user, batchId, payload }) {
  const instituteId = requireInstituteId(user);
  await assertBatchExists(batchId, instituteId, "Batch not found");

  const currentTeacherCount = await countTeachersByInstitute(instituteId);
  await checkPlanLimitForInstitute(instituteId, { teachers: currentTeacherCount });

  if (await findUserByEmail(payload.email)) {
    throw new ConflictError("Email is already registered");
  }

  // FIXED: Same as student — random temp password instead of hardcoded "Teacher@123".
  const tempPassword = generateTemporaryPassword();

  const result = await createTeacherAndAssign({
    instituteId,
    batchId,
    userData: { name: payload.name, email: payload.email },
    passwordHash: await hashPassword(tempPassword),
    teacherData: { phone: payload.phone },
  });

  invalidateBatchListCacheForInstitute(instituteId);
  invalidateBatchAnalysis(batchId, instituteId);
  invalidateInstituteDashboards(instituteId);

  return {
    ...result.teacher,
    user: withoutPasswordHash(result.user),
    tempPassword,
  };
}

export async function assignSubject({ user, batchId, payload }) {
  const instituteId = requireInstituteId(user);
  await assertBatchExists(batchId, instituteId);

  const validTeacher = await listValidTeacherIds([payload.teacherId], instituteId);
  if (!validTeacher.length) throw new ValidationError("Teacher does not belong to this institute");

  await assignSubjectToBatch({ batchId, subjectName: payload.subjectName, teacherId: payload.teacherId });
  invalidateBatchListCacheForInstitute(instituteId);
  invalidateBatchAnalysis(batchId, instituteId);
}

export async function removeSubjectFromBatch({ user, batchId, subjectId }) {
  const instituteId = requireInstituteId(user);
  await assertBatchExists(batchId, instituteId);
  await removeSubject(batchId, subjectId);
  invalidateBatchListCacheForInstitute(instituteId);
  invalidateBatchAnalysis(batchId, instituteId);
}

export async function updateSubject({ user, batchId, subjectId, payload }) {
  const instituteId = requireInstituteId(user);
  
  const batch = await findBatchByInstitute(batchId, instituteId);
  if (!batch) throw new NotFoundError("Batch not found");

  if (payload.teacherId) {
    const validTeachers = await listValidTeacherIds([payload.teacherId], instituteId);
    if (validTeachers.length === 0) throw new ValidationError("Invalid or unauthorized teacher ID");
  }

  await updateBatchSubject({
    batchId,
    subjectId,
    subjectName: payload.subjectName,
    teacherId: payload.teacherId,
  });
  invalidateBatchListCacheForInstitute(instituteId);
  invalidateBatchAnalysis(batchId, instituteId);
}
