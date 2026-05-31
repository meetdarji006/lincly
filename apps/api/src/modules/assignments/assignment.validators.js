import {
  createBatchAssignmentSchema,
  saveAssignmentCompletionsSchema,
  setAssignmentCompletionSchema,
} from "@lincly/shared";
import { parseSchema } from "../../lib/validation.js";

export function parseAssignmentListQuery(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.max(1, parseInt(query.limit, 10) || 10);
  const dueDate = typeof query.dueDate === "string" && query.dueDate.trim() ? query.dueDate.trim() : undefined;
  const batchSubjectId =
    typeof query.batchSubjectId === "string" && query.batchSubjectId !== "all"
      ? query.batchSubjectId
      : undefined;

  return {
    dueDate,
    batchSubjectId,
    page,
    limit,
    offset: (page - 1) * limit,
  };
}

export function parseCreateAssignmentBody(body) {
  const data = parseSchema(createBatchAssignmentSchema, body);
  return {
    ...data,
    title: data.title.trim(),
    description: data.description ?? null,
  };
}

export function parseSetCompletionBody(body) {
  return parseSchema(setAssignmentCompletionSchema, body);
}

export function parseSaveCompletionsBody(body) {
  return parseSchema(saveAssignmentCompletionsSchema, body);
}
