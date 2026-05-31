import { ValidationError } from "../../lib/errors.js";

export function parseFeeListQuery(query) {
  const { batchId, feePeriod, search = "", status } = query;
  if (!batchId) throw new ValidationError("batchId is required");
  if (!feePeriod) throw new ValidationError("feePeriod is required");

  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.max(1, parseInt(query.limit, 10) || 20);

  return { batchId, feePeriod, search, status, page, limit, offset: (page - 1) * limit };
}

export function parseBulkFeeBody(body) {
  const { batchId, feePeriod, amount, dueDate } = body;
  if (!batchId) throw new ValidationError("batchId is required");
  if (!feePeriod) throw new ValidationError("feePeriod is required");
  if (!amount || amount <= 0) throw new ValidationError("amount must be a positive number");
  return { batchId, feePeriod, amount, dueDate };
}

export function parseUpdateFeeBody(body) {
  return {
    paidAmount: body.paidAmount,
    status: body.status,
    notes: body.notes,
  };
}

export function parseCreateFeeBody(body) {
  const { batchId, studentId, feePeriod, amount, paidAmount = 0, status = "unpaid", dueDate, notes } = body;
  if (!batchId || !studentId || !feePeriod || !amount) {
    throw new ValidationError("batchId, studentId, feePeriod, amount are required");
  }
  return { batchId, studentId, feePeriod, amount, paidAmount, status, dueDate, notes };
}
