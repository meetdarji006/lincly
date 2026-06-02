import {
  assignSubjectToBatchSchema,
  assignUsersToBatchSchema,
  createBatchSchema,
  createStudentSchema,
  createTeacherSchema,
  updateBatchSchema,
  updateSubjectSchema,
} from "@lincly/shared";
import { parseSchema } from "../../lib/validation.js";

export const parseCreateBatch = (body) => parseSchema(createBatchSchema, body);
export const parseUpdateBatch = (body) => parseSchema(updateBatchSchema, body);
export const parseAssignUsers = (body) => parseSchema(assignUsersToBatchSchema, body);
export const parseCreateStudent = (body) => parseSchema(createStudentSchema, body);
export const parseCreateTeacher = (body) => parseSchema(createTeacherSchema, body);
export const parseAssignSubject = (body) => parseSchema(assignSubjectToBatchSchema, body);
export const parseUpdateSubject = (body) => parseSchema(updateSubjectSchema, body);
