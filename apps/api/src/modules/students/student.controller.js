import { asyncHandler } from "../../lib/async-handler.js";
import { success } from "../../lib/utils.js";
import { createStudent as createStudentService, listStudents, updateStudent as updateStudentService, listBatchStudents as listBatchStudentsService, listPendingStudents as listPendingStudentsService, approveStudent as approveStudentService, rejectStudent as rejectStudentService, deleteStudent as deleteStudentService } from "./student.service.js";
import { parseCreateStudent, parseStudentListQuery, parseUpdateStudent } from "./student.validators.js";
import { auditLog } from "../../lib/audit.js";

export const createStudent = asyncHandler(async (req, res) => {
  const result = await createStudentService({ user: req.user, payload: parseCreateStudent(req.body) });
  auditLog({
    req,
    action: "student.create",
    entityType: "student",
    entityId: result.student?.id,
    metadata: { studentName: result.student?.name, email: result.student?.email },
  });
  return success(res, result, "Student created successfully", 201);
});

export const updateStudent = asyncHandler(async (req, res) => {
  const payload = parseUpdateStudent(req.body);
  await updateStudentService({ user: req.user, studentId: req.params.studentId, payload });
  auditLog({
    req,
    action: "student.update",
    entityType: "student",
    entityId: req.params.studentId,
    diff: { after: payload },
  });
  return success(res, null, "Student updated successfully", 200);
});

export const getStudents = asyncHandler(async (req, res) => {
  const result = await listStudents({ user: req.user, query: parseStudentListQuery(req.query) });
  const message = req.user.instituteId ? "Students retrieved successfully" : "No institute found";
  return success(res, result, message, 200);
});

export const getBatchStudents = asyncHandler(async (req, res) => {
  const result = await listBatchStudentsService({
    user: req.user,
    batchId: req.params.batchId,
    query: parseStudentListQuery(req.query),
  });
  return success(res, result, "Batch students retrieved successfully", 200);
});

export const getPendingStudents = asyncHandler(async (req, res) => {
  const result = await listPendingStudentsService(req.user.instituteId, req.query.batchId);
  return success(res, { students: result }, "Pending students retrieved successfully", 200);
});

export const approveStudentRequest = asyncHandler(async (req, res) => {
  const { studentName, email } = await approveStudentService(req.user, req.params.studentId);
  auditLog({
    req,
    action: "student.approve",
    entityType: "student",
    entityId: req.params.studentId,
    metadata: { studentName, email },
  });
  return success(res, null, "Student approved successfully", 200);
});

export const rejectStudentRequest = asyncHandler(async (req, res) => {
  const { studentName, email } = await rejectStudentService(req.user, req.params.studentId);
  auditLog({
    req,
    action: "student.reject",
    entityType: "student",
    entityId: req.params.studentId,
    metadata: { studentName, email },
  });
  return success(res, null, "Student request rejected", 200);
});

export const deleteStudentHandler = asyncHandler(async (req, res) => {
  const { studentName, email } = await deleteStudentService({ user: req.user, studentId: req.params.studentId });
  auditLog({
    req,
    action: "student.delete",
    entityType: "student",
    entityId: req.params.studentId,
    metadata: { studentName, email },
  });
  return success(res, null, "Student deleted successfully", 200);
});
