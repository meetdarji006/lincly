import { asyncHandler } from "../../lib/async-handler.js";
import { success } from "../../lib/utils.js";
import { createTeacher as createTeacherService, listTeachers, updateTeacher as updateTeacherService, deleteTeacher as deleteTeacherService } from "./teacher.service.js";
import { parseCreateTeacher, parseTeacherListQuery, parseUpdateTeacher } from "./teacher.validators.js";
import { auditLog } from "../../lib/audit.js";

export const createTeacher = asyncHandler(async (req, res) => {
  const result = await createTeacherService({ user: req.user, payload: parseCreateTeacher(req.body) });
  auditLog({
    req,
    action: "teacher.create",
    entityType: "teacher",
    entityId: result.teacher?.id,
    metadata: { teacherName: result.teacher?.name, email: result.teacher?.email },
  });
  return success(res, result, "Teacher created successfully", 201);
});

export const getTeachers = asyncHandler(async (req, res) => {
  const result = await listTeachers({ user: req.user, query: parseTeacherListQuery(req.query) });
  const message = req.user.instituteId ? "Teachers retrieved successfully" : "No institute found";
  return success(res, result, message, 200);
});

export const updateTeacher = asyncHandler(async (req, res) => {
  const result = await updateTeacherService({
    user: req.user,
    teacherId: req.params.teacherId,
    payload: parseUpdateTeacher(req.body),
  });
  auditLog({
    req,
    action: "teacher.update",
    entityType: "teacher",
    entityId: req.params.teacherId,
  });
  return success(res, result, "Teacher updated successfully", 200);
});

export const deleteTeacher = asyncHandler(async (req, res) => {
  await deleteTeacherService({
    user: req.user,
    teacherId: req.params.teacherId,
  });
  auditLog({
    req,
    action: "teacher.delete",
    entityType: "teacher",
    entityId: req.params.teacherId,
  });
  return success(res, null, "Teacher deleted successfully", 200);
});
