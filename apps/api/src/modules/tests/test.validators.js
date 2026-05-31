import { createTestSchema, saveTestMarksSchema } from "@lincly/shared";
import { parseSchema } from "../../lib/validation.js";

export const parseCreateTest = (body) => parseSchema(createTestSchema, body);
export const parseSaveTestMarks = (body) => parseSchema(saveTestMarksSchema, body);

export function parseStudentTestsQuery(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.max(1, parseInt(query.limit, 10) || 10);
  const search = typeof query.search === "string" && query.search.trim() ? query.search.trim().toLowerCase() : undefined;
  const subject = typeof query.subject === "string" && query.subject !== "all" ? query.subject.trim() : undefined;

  return {
    page,
    limit,
    offset: (page - 1) * limit,
    search,
    subject,
  };
}
