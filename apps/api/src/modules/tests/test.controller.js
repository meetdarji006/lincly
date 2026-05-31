import { asyncHandler } from "../../lib/async-handler.js";
import { success } from "../../lib/utils.js";
import { createTest as createTestService, deleteTest as deleteTestService, getTestDetails, listTests, saveTestMarks as saveTestMarksService, listStudentTests as listStudentTestsService } from "./test.service.js";
import { parseCreateTest, parseSaveTestMarks, parseStudentTestsQuery } from "./test.validators.js";
import { auditLog } from "../../lib/audit.js";

export const createTest = asyncHandler(async (req, res) => {
  const test = await createTestService({ user: req.user, batchId: req.params.batchId, payload: parseCreateTest(req.body) });
  auditLog({
    req,
    action: "test.create",
    entityType: "test",
    entityId: test.id,
    metadata: { testName: test.name, batchId: req.params.batchId, subjectName: test.subjectName },
  });
  return success(res, { test }, "Test created successfully", 201);
});

export const getTestsByBatch = asyncHandler(async (req, res) => {
  const result = await listTests({ user: req.user, batchId: req.params.batchId });
  return success(res, result, "Tests retrieved successfully", 200);
});

export const getTestById = asyncHandler(async (req, res) => {
  const result = await getTestDetails({ user: req.user, batchId: req.params.batchId, testId: req.params.testId });
  return success(res, result, "Test details retrieved successfully", 200);
});

export const saveTestMarks = asyncHandler(async (req, res) => {
  const { marks } = parseSaveTestMarks(req.body);
  await saveTestMarksService({ user: req.user, batchId: req.params.batchId, testId: req.params.testId, marks });
  auditLog({
    req,
    action: "test.marks.save",
    entityType: "test.marks",
    entityId: req.params.testId,
    metadata: { testId: req.params.testId, batchId: req.params.batchId, count: marks.length },
  });
  return success(res, null, "Marks saved successfully", 200);
});

export const deleteTest = asyncHandler(async (req, res) => {
  await deleteTestService({ user: req.user, batchId: req.params.batchId, testId: req.params.testId });
  auditLog({
    req,
    action: "test.delete",
    entityType: "test",
    entityId: req.params.testId,
    metadata: { testId: req.params.testId, batchId: req.params.batchId },
  });
  return success(res, null, "Test deleted successfully", 200);
});

export const getStudentTests = asyncHandler(async (req, res) => {
  const result = await listStudentTestsService({
    user: req.user,
    batchId: req.params.batchId,
    filters: parseStudentTestsQuery(req.query),
  });
  return success(res, result, "Student tests retrieved successfully", 200);
});
