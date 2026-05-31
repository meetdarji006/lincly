import { asyncHandler } from "../../lib/async-handler.js";
import { success } from "../../lib/utils.js";
import {
  createAssignment as createAssignmentService,
  deleteAssignment as deleteAssignmentService,
  listAssignments,
  saveAssignmentCompletions as saveAssignmentCompletionsService,
  setAssignmentCompletion as setAssignmentCompletionService,
} from "./assignment.service.js";
import {
  parseAssignmentListQuery,
  parseCreateAssignmentBody,
  parseSaveCompletionsBody,
  parseSetCompletionBody,
} from "./assignment.validators.js";
import { auditLog } from "../../lib/audit.js";

export const getAssignmentsByDate = asyncHandler(async (req, res) => {
  const result = await listAssignments({
    batchId: req.params.batchId,
    user: req.user,
    filters: parseAssignmentListQuery(req.query),
  });
  return success(res, result, "Assignments retrieved successfully", 200);
});

export const createAssignment = asyncHandler(async (req, res) => {
  const payload = parseCreateAssignmentBody(req.body);
  const assignment = await createAssignmentService({
    batchId: req.params.batchId,
    user: req.user,
    payload,
  });
  auditLog({
    req,
    action: "assignment.create",
    entityType: "assignment",
    entityId: assignment.id,
    metadata: { title: assignment.title, batchId: req.params.batchId, dueDate: assignment.dueDate },
  });
  return success(res, { assignment }, "Assignment created successfully", 201);
});

export const deleteAssignment = asyncHandler(async (req, res) => {
  await deleteAssignmentService({
    batchId: req.params.batchId,
    assignmentId: req.params.assignmentId,
    user: req.user,
  });
  auditLog({
    req,
    action: "assignment.delete",
    entityType: "assignment",
    entityId: req.params.assignmentId,
    metadata: { batchId: req.params.batchId },
  });
  return success(res, null, "Assignment deleted successfully", 200);
});

export const setAssignmentCompletion = asyncHandler(async (req, res) => {
  const result = await setAssignmentCompletionService({
    batchId: req.params.batchId,
    assignmentId: req.params.assignmentId,
    user: req.user,
    payload: parseSetCompletionBody(req.body),
  });
  return success(res, result, "Completion updated successfully", 200);
});

export const saveAssignmentCompletions = asyncHandler(async (req, res) => {
  const { records } = parseSaveCompletionsBody(req.body);
  await saveAssignmentCompletionsService({
    batchId: req.params.batchId,
    assignmentId: req.params.assignmentId,
    user: req.user,
    records,
  });
  auditLog({
    req,
    action: "assignment.completions.save",
    entityType: "assignment.completion",
    entityId: req.params.assignmentId,
    metadata: { batchId: req.params.batchId, count: records.length },
  });
  return success(res, null, "Completions saved successfully", 200);
});
