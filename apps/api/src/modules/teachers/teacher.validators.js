import { createTeacherSchema, updateTeacherSchema } from "@lincly/shared";
import { parseSchema } from "../../lib/validation.js";

export function parseCreateTeacher(body) {
  return parseSchema(createTeacherSchema, body);
}

export function parseUpdateTeacher(body) {
  return parseSchema(updateTeacherSchema, body);
}

export function parseTeacherListQuery(query) {
  const page = Math.max(1, parseInt(query.page ?? "1", 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit ?? "50", 10) || 50));
  return {
    page,
    limit,
    offset: (page - 1) * limit,
  };
}
