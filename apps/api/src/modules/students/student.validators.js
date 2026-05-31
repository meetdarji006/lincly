import { createStudentSchema, updateStudentSchema } from "@lincly/shared";
import { parseSchema } from "../../lib/validation.js";

export const parseCreateStudent = (body) => parseSchema(createStudentSchema, body);
export const parseUpdateStudent = (body) => parseSchema(updateStudentSchema, body);

export function parseStudentListQuery(query) {
  const page = Math.max(1, parseInt(query.page ?? "1", 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit ?? "20", 10) || 20));
  const after = (query.after ?? "").trim();
  let cursorName = null;
  let cursorId = null;
  if (after) {
    const sep = after.indexOf("|");
    if (sep > 0) {
      cursorName = decodeURIComponent(after.slice(0, sep));
      cursorId = after.slice(sep + 1);
    }
  }
  return {
    page,
    limit,
    offset: (page - 1) * limit,
    search: (query.search ?? "").trim(),
    cursorName,
    cursorId,
    useKeyset: Boolean(cursorName && cursorId),
  };
}
