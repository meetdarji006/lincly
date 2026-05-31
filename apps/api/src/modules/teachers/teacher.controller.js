import { asyncHandler } from "../../lib/async-handler.js";
import { success } from "../../lib/utils.js";
import { createTeacher as createTeacherService, listTeachers } from "./teacher.service.js";
import { parseCreateTeacher, parseTeacherListQuery } from "./teacher.validators.js";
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
