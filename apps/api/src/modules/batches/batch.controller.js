import { asyncHandler } from "../../lib/async-handler.js";
import { success } from "../../lib/utils.js";
import * as batchService from "./batch.service.js";
import {
  parseAssignSubject,
  parseAssignUsers,
  parseCreateBatch,
  parseCreateStudent,
  parseCreateTeacher,
  parseUpdateBatch,
  parseUpdateSubject,
} from "./batch.validators.js";
import { auditLog } from "../../lib/audit.js";

export const createBatch = asyncHandler(async (req, res) => {
  const batch = await batchService.createBatch({ user: req.user, payload: parseCreateBatch(req.body) });
  auditLog({
    req,
    action: "batch.create",
    entityType: "batch",
    entityId: batch.id,
    metadata: { batchName: batch.name },
  });
  return success(res, { batch }, "Batch created successfully", 201);
});

export const updateBatch = asyncHandler(async (req, res) => {
  const payload = parseUpdateBatch(req.body);
  const batch = await batchService.updateBatch({ user: req.user, batchId: req.params.batchId, payload });
  auditLog({
    req,
    action: "batch.update",
    entityType: "batch",
    entityId: req.params.batchId,
    diff: { after: payload },
    metadata: { batchName: batch?.name },
  });
  return success(res, { batch }, "Batch updated successfully", 200);
});

export const getBatches = asyncHandler(async (req, res) => {
  const result = await batchService.listBatches({ user: req.user });
  const message = req.user.instituteId ? "Batches retrieved successfully" : "No institute found";
  return success(res, result, message, 200);
});

export const getBatchById = asyncHandler(async (req, res) => {
  const result = await batchService.getBatchDetail({ user: req.user, batchId: req.params.batchId });
  return success(res, result, "Batch details retrieved successfully", 200);
});

export const assignStudents = asyncHandler(async (req, res) => {
  const { userIds } = parseAssignUsers(req.body);
  const message = await batchService.assignStudents({ user: req.user, batchId: req.params.batchId, studentIds: userIds });
  auditLog({
    req,
    action: "batch.student.assign",
    entityType: "batch.student",
    entityId: req.params.batchId,
    metadata: { batchId: req.params.batchId, count: userIds.length, studentIds: userIds },
  });
  return success(res, null, message, 200);
});

export const assignTeachers = asyncHandler(async (req, res) => {
  const { userIds } = parseAssignUsers(req.body);
  const message = await batchService.assignTeachers({ user: req.user, batchId: req.params.batchId, teacherIds: userIds });
  auditLog({
    req,
    action: "batch.teacher.assign",
    entityType: "batch.teacher",
    entityId: req.params.batchId,
    metadata: { batchId: req.params.batchId, count: userIds.length, teacherIds: userIds },
  });
  return success(res, null, message, 200);
});

export const removeStudentFromBatch = asyncHandler(async (req, res) => {
  await batchService.removeStudentFromBatch({ user: req.user, batchId: req.params.batchId, studentId: req.params.studentId });
  auditLog({
    req,
    action: "batch.student.remove",
    entityType: "batch.student",
    entityId: req.params.studentId,
    metadata: { batchId: req.params.batchId, studentId: req.params.studentId },
  });
  return success(res, null, "Student removed from batch", 200);
});

export const removeTeacherFromBatch = asyncHandler(async (req, res) => {
  await batchService.removeTeacherFromBatch({ user: req.user, batchId: req.params.batchId, teacherId: req.params.teacherId });
  auditLog({
    req,
    action: "batch.teacher.remove",
    entityType: "batch.teacher",
    entityId: req.params.teacherId,
    metadata: { batchId: req.params.batchId, teacherId: req.params.teacherId },
  });
  return success(res, null, "Teacher removed from batch", 200);
});

export const createAndAssignStudent = asyncHandler(async (req, res) => {
  const student = await batchService.createAndAssignStudent({ user: req.user, batchId: req.params.batchId, payload: parseCreateStudent(req.body) });
  auditLog({
    req,
    action: "student.create",
    entityType: "student",
    entityId: student.id,
    metadata: { studentName: student.name, email: student.user?.email, batchId: req.params.batchId },
  });
  return success(res, { student }, "Student created and assigned to batch", 201);
});

export const createAndAssignTeacher = asyncHandler(async (req, res) => {
  const teacher = await batchService.createAndAssignTeacher({ user: req.user, batchId: req.params.batchId, payload: parseCreateTeacher(req.body) });
  auditLog({
    req,
    action: "teacher.create",
    entityType: "teacher",
    entityId: teacher.id,
    metadata: { teacherName: teacher.name, email: teacher.user?.email, batchId: req.params.batchId },
  });
  return success(res, { teacher }, "Teacher created and assigned to batch", 201);
});

export const assignSubject = asyncHandler(async (req, res) => {
  const payload = parseAssignSubject(req.body);
  await batchService.assignSubject({ user: req.user, batchId: req.params.batchId, payload });
  auditLog({
    req,
    action: "batch.subject.assign",
    entityType: "batch.subject",
    entityId: req.params.batchId,
    metadata: { batchId: req.params.batchId, subjectName: payload.subjectName, teacherId: payload.teacherId },
  });
  return success(res, null, "Subject assigned successfully", 200);
});

export const removeSubjectFromBatch = asyncHandler(async (req, res) => {
  await batchService.removeSubjectFromBatch({ user: req.user, batchId: req.params.batchId, subjectId: req.params.subjectId });
  auditLog({
    req,
    action: "batch.subject.remove",
    entityType: "batch.subject",
    entityId: req.params.subjectId,
    metadata: { batchId: req.params.batchId, subjectId: req.params.subjectId },
  });
  return success(res, null, "Subject removed successfully", 200);
});

export const updateSubject = asyncHandler(async (req, res) => {
  const payload = parseUpdateSubject(req.body);
  await batchService.updateSubject({
    user: req.user,
    batchId: req.params.batchId,
    subjectId: req.params.subjectId,
    payload,
  });
  auditLog({
    req,
    action: "batch.subject.update",
    entityType: "batch.subject",
    entityId: req.params.subjectId,
    metadata: { batchId: req.params.batchId, subjectId: req.params.subjectId, ...payload },
  });
  return success(res, null, "Subject updated successfully", 200);
});
