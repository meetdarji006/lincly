import { ROLES } from "@lincly/shared";
import { NotFoundError, ValidationError } from "../../lib/errors.js";
import { requireInstituteId } from "../../lib/tenant.js";
import { assertCanManageTestForSubject } from "./test.permissions.js";
import {
  createTestRecord,
  deleteTestRecord,
  findBatchByInstitute,
  findStudentByUserId,
  findTestInBatch,
  listBatchStudentIds,
  listBatchStudents,
  listMarksByStudent,
  listMarksByTest,
  listTestsByBatch,
  upsertTestMarks,
} from "./test.repository.js";
import { serializeTestDetails, serializeTestsForStudent } from "./test.serializer.js";
import { scheduleLeaderboardRecalculation } from "../dashboard/leaderboard/leaderboard.service.js";
import { notifyTestMarks } from "../../lib/notifications.js";
import { logger } from "../../middleware/logger.js";
import {
  invalidateStudentDashboards,
  invalidateBatchAnalysis,
  invalidateOwnerBatchAnalysis,
  invalidateInstituteDashboards,
} from "../dashboard/dashboard.cache.js";
import { dashboardRepository } from "../dashboard/dashboard.repository.js";
import {
  listPaginatedStudentTests,
  listStudentTestSubjects,
} from "./test.repository.js";

async function assertBatchExists(batchId, instituteId) {
  const batch = await findBatchByInstitute(batchId, instituteId);
  if (!batch) throw new NotFoundError("Batch not found or unauthorized");
  return batch;
}

export async function createTest({ user, batchId, payload }) {
  const instituteId = requireInstituteId(user);
  await assertBatchExists(batchId, instituteId);
  await assertCanManageTestForSubject(user, batchId, payload.subjectName);
  const test = await createTestRecord({ batchId, ...payload });

  invalidateBatchAnalysis(batchId, instituteId);
  invalidateOwnerBatchAnalysis(instituteId);
  invalidateInstituteDashboards(instituteId);

  return test;
}

export async function listTests({ user, batchId }) {
  await assertBatchExists(batchId, requireInstituteId(user));

  if (user.role !== ROLES.STUDENT) {
    const batchTests = await listTestsByBatch(batchId);
    return { tests: batchTests };
  }

  // Student path — run test fetch and student fetch in parallel
  const [batchTests, student] = await Promise.all([
    listTestsByBatch(batchId),
    findStudentByUserId(user.id)
  ]);

  if (!student) return { tests: batchTests };
  
  const marks = await listMarksByStudent(student.id);
  return { tests: serializeTestsForStudent(batchTests, marks) };
}

export async function getTestDetails({ user, batchId, testId }) {
  await assertBatchExists(batchId, requireInstituteId(user));
  const test = await findTestInBatch(testId, batchId);
  if (!test) throw new NotFoundError("Test not found");

  const [students, marks] = await Promise.all([listBatchStudents(batchId), listMarksByTest(testId)]);
  return serializeTestDetails(test, students, marks);
}

export async function saveTestMarks({ user, batchId, testId, marks }) {
  const instituteId = requireInstituteId(user);
  await assertBatchExists(batchId, instituteId);
  const test = await findTestInBatch(testId, batchId);
  if (!test) throw new NotFoundError("Test not found");

  await assertCanManageTestForSubject(user, batchId, test.subjectName);

  for (const mark of marks) {
    if (mark.marksObtained !== null && mark.marksObtained > test.maxMarks) {
      throw new ValidationError(`Marks obtained (${mark.marksObtained}) cannot be greater than max marks (${test.maxMarks})`);
    }
  }

  const validStudentIdSet = new Set((await listBatchStudentIds(batchId)).map((student) => student.id));
  const filteredMarks = marks.filter((mark) => validStudentIdSet.has(mark.studentId));
  await upsertTestMarks(testId, filteredMarks);

  // Fire-and-forget: Send real-time WhatsApp Test Result alerts in the background
  // notifyTestMarks({ instituteId, batchId, testId, marks: filteredMarks }).catch((err) => {
  //   logger.error({ err }, "[TestMarksNotification] Background trigger failed");
  // });

  scheduleLeaderboardRecalculation(batchId, instituteId);

  const updatedStudentIds = filteredMarks.map((m) => m.studentId);
  const userIdMap = await dashboardRepository.findStudentUserIds(updatedStudentIds, instituteId);
  invalidateStudentDashboards(userIdMap, instituteId);

  invalidateBatchAnalysis(batchId, instituteId);
  invalidateOwnerBatchAnalysis(instituteId);
  invalidateInstituteDashboards(instituteId);
}

export async function deleteTest({ user, batchId, testId }) {
  const instituteId = requireInstituteId(user);
  await assertBatchExists(batchId, instituteId);
  const test = await findTestInBatch(testId, batchId);
  if (!test) throw new NotFoundError("Test not found");

  await assertCanManageTestForSubject(user, batchId, test.subjectName);
  await deleteTestRecord(testId, batchId);

  const studentIds = (await listBatchStudentIds(batchId)).map((s) => s.id);
  const userIdMap = await dashboardRepository.findStudentUserIds(studentIds, instituteId);
  invalidateStudentDashboards(userIdMap, instituteId);

  invalidateBatchAnalysis(batchId, instituteId);
  invalidateOwnerBatchAnalysis(instituteId);
  invalidateInstituteDashboards(instituteId);
}

export async function listStudentTests({ user, batchId, filters }) {
  const instituteId = requireInstituteId(user);
  await assertBatchExists(batchId, instituteId);

  const student = await findStudentByUserId(user.id);
  if (!student) return { tests: [], hasMore: false, page: filters.page, subjects: [] };

  const [tests, subjects] = await Promise.all([
    listPaginatedStudentTests(student.id, batchId, filters),
    listStudentTestSubjects(student.id, batchId),
  ]);

  const hasMore = tests.length > filters.limit;
  const testsToReturn = hasMore ? tests.slice(0, filters.limit) : tests;

  return {
    tests: testsToReturn,
    hasMore,
    page: filters.page,
    subjects: subjects.map((s) => s.subjectName),
  };
}
