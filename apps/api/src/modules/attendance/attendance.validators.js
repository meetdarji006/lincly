import { ValidationError } from "../../lib/errors.js";

export function parseAttendanceQuery(params, query) {
  const { batchId } = params;
  const { date } = query;

  if (!batchId || !date) {
    throw new ValidationError("batchId and date are required");
  }

  return { batchId, date };
}

export function parseSaveAttendanceBody(params, body) {
  const { batchId } = params;
  const { date, records } = body;

  if (!batchId || !date || !Array.isArray(records)) {
    throw new ValidationError("Invalid payload");
  }

  return { batchId, date, records };
}

export function parseMonthlyAttendanceQuery(query) {
  const { month } = query;

  if (!month || !/^\d{4}-\d{2}$/.test(month)) {
    throw new ValidationError("month is required in YYYY-MM format");
  }

  return { month };
}
