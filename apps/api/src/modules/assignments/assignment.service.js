import { ROLES } from "@lincly/shared";
import { ConflictError, NotFoundError, ValidationError } from "../../lib/errors.js";
import { requireInstituteId } from "../../lib/tenant.js";
import {
  assignmentListCache,
  buildAssignmentListCacheKey,
  invalidateAssignmentListCache,
} from "./assignment.cache.js";
import { assertCanManageSubject } from "./assignment.permissions.js";
import {
  createAssignmentRecord,
  deleteAssignmentById,
  findAssignmentWithSubject,
  findBatchByInstitute,
  findBatchStudentMembership,
  findBatchSubject,
  findStudentByUserAndInstitute,
  listAssignmentsWithSubjects,
  listBatchStudentIds,
  listCompletionsByAssignmentIds,
  upsertAssignmentCompletion,
  upsertAssignmentCompletions,
} from "./assignment.repository.js";
import {
  groupCompletionsByAssignment,
  serializeAssignmentList,
  serializeAssignmentsForRole,
} from "./assignment.serializer.js";
import { scheduleLeaderboardRecalculation } from "../dashboard/leaderboard/leaderboard.service.js";
import {
  invalidateStudentDashboard,
  invalidateStudentDashboards,
  invalidateBatchAnalysis,

} from "../dashboard/dashboard.cache.js";
import { dashboardRepository } from "../dashboard/dashboard.repository.js";

async function assertBatchExists(batchId, instituteId) {
  const batch = await findBatchByInstitute(batchId, instituteId);
  if (!batch) throw new NotFoundError("Batch", batchId);
  return batch;
}

async function getStudentId(user) {
  const student = await findStudentByUserAndInstitute(user.id, user.instituteId);
  return student?.id ?? null;
}

async function buildAssignmentList(batchId, instituteId, filters) {
  await assertBatchExists(batchId, instituteId);

  const rows = await listAssignmentsWithSubjects({
    batchId,
    instituteId,
    dueDate: filters.dueDate,
    batchSubjectId: filters.batchSubjectId,
    limit: filters.limit,
    offset: filters.offset,
  });

  const hasMore = rows.length > filters.limit;
  const assignmentsToReturn = hasMore ? rows.slice(0, filters.limit) : rows;
  const assignmentIds = assignmentsToReturn.map((row) => row.assignment.id);
  const completions = await listCompletionsByAssignmentIds(assignmentIds);

  return serializeAssignmentList(
    assignmentsToReturn,
    groupCompletionsByAssignment(completions),
    hasMore,
    filters.page
  );
}

export async function listAssignments({ batchId, user, filters }) {
  const instituteId = requireInstituteId(user);
  const cacheKey = buildAssignmentListCacheKey({
    batchId,
    instituteId,
    dueDate: filters.dueDate,
    batchSubjectId: filters.batchSubjectId,
    page: filters.page,
    limit: filters.limit,
  });

  const result = await assignmentListCache.getOrBuild(cacheKey, () =>
    buildAssignmentList(batchId, instituteId, filters)
  );

  if (user.role !== ROLES.STUDENT) return result;
  return serializeAssignmentsForRole(result, user, await getStudentId(user));
}

export async function createAssignment({ batchId, user, payload }) {
  const instituteId = requireInstituteId(user);
  await assertBatchExists(batchId, instituteId);

  const subject = await findBatchSubject(payload.batchSubjectId, batchId);
  if (!subject) throw new ValidationError("Subject is not part of this batch");

  await assertCanManageSubject(user, subject.teacherId);

  try {
    const assignment = await createAssignmentRecord({
      instituteId,
      batchId,
      batchSubjectId: payload.batchSubjectId,
      title: payload.title,
      description: payload.description,
      dueDate: payload.dueDate,
      createdByUserId: user.id,
    });

    const batchStudents = await listBatchStudentIds(batchId);
    if (batchStudents.length > 0) {
      const completionRecords = batchStudents.map((s) => ({
        assignmentId: assignment.id,
        studentId: s.studentId,
        isDone: false,
      }));
      await upsertAssignmentCompletions(assignment.id, completionRecords);
    }

    invalidateAssignmentListCache(batchId, instituteId);
    invalidateBatchAnalysis(batchId, instituteId);
      return assignment;
  } catch (err) {
    const code = err?.code ?? err?.cause?.code;
    if (code === "23505") {
      throw new ConflictError("An assignment with this title already exists for this subject and date");
    }
    throw err;
  }
}

export async function deleteAssignment({ batchId, assignmentId, user }) {
  const instituteId = requireInstituteId(user);
  const row = await findAssignmentWithSubject(assignmentId, batchId, instituteId);
  if (!row) throw new NotFoundError("Assignment", assignmentId);

  await assertCanManageSubject(user, row.subject.teacherId);
  await deleteAssignmentById(assignmentId);
  invalidateAssignmentListCache(batchId, instituteId);
  invalidateBatchAnalysis(batchId, instituteId);
}

export async function setAssignmentCompletion({ batchId, assignmentId, user, payload }) {
  const instituteId = requireInstituteId(user);
  const row = await findAssignmentWithSubject(assignmentId, batchId, instituteId);
  if (!row) throw new NotFoundError("Assignment", assignmentId);

  await assertCanManageSubject(user, row.subject.teacherId);

  const membership = await findBatchStudentMembership(batchId, payload.studentId);
  if (!membership) throw new ValidationError("Student is not in this batch");

  await upsertAssignmentCompletion({
    assignmentId,
    studentId: payload.studentId,
    isDone: payload.isDone,
  });
  invalidateAssignmentListCache(batchId, instituteId);
  invalidateBatchAnalysis(batchId, instituteId);
  scheduleLeaderboardRecalculation(batchId, instituteId);
  const userIdMap = await dashboardRepository.findStudentUserIds([payload.studentId], instituteId);
  invalidateStudentDashboards(userIdMap, instituteId);

  return { studentId: payload.studentId, isDone: payload.isDone };
}

function validateCompletionRecords(records, allowedStudentIds) {
  if (records.length !== allowedStudentIds.size) {
    throw new ValidationError("Provide exactly one status entry for each student in the batch");
  }

  const seen = new Set();
  for (const record of records) {
    if (!allowedStudentIds.has(record.studentId)) {
      throw new ValidationError("One or more students are not in this batch");
    }
    if (seen.has(record.studentId)) {
      throw new ValidationError("Duplicate student in records");
    }
    seen.add(record.studentId);
  }
}

export async function saveAssignmentCompletions({ batchId, assignmentId, user, records }) {
  const instituteId = requireInstituteId(user);
  const row = await findAssignmentWithSubject(assignmentId, batchId, instituteId);
  if (!row) throw new NotFoundError("Assignment", assignmentId);

  await assertCanManageSubject(user, row.subject.teacherId);

  const batchStudents = await listBatchStudentIds(batchId);
  const allowedStudentIds = new Set(batchStudents.map((student) => student.studentId));
  validateCompletionRecords(records, allowedStudentIds);

  await upsertAssignmentCompletions(assignmentId, records);
  invalidateAssignmentListCache(batchId, instituteId);
  invalidateBatchAnalysis(batchId, instituteId);
  scheduleLeaderboardRecalculation(batchId, instituteId);
  const studentIds = records.map((r) => r.studentId);
  const userIdMap = await dashboardRepository.findStudentUserIds(studentIds, instituteId);
  invalidateStudentDashboards(userIdMap, instituteId);
}
