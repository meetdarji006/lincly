import { NotFoundError, ValidationError } from "../../lib/errors.js";
import { requireInstituteId } from "../../lib/tenant.js";
import { assertCanManageFees } from "./fee.permissions.js";
import { findStudentByInstitute } from "../students/student.repository.js";
import {
  countBatchFees,
  createFeeRecord,
  findBatchByInstitute,
  findFeeByInstitute,
  listBatchStudentIds,
  listBatchStudents,
  listBatchFeesPage,
  listFeeRecords,
  summarizeBatchFees,
  summarizeBatchFeesSQL,
  updateFeeRecord,
  upsertBulkFees,
} from "./fee.repository.js";
import { mergeStudentsWithFees } from "./fee.serializer.js";

async function assertBatchExists(batchId, instituteId) {
  const batch = await findBatchByInstitute(batchId, instituteId);
  if (!batch) throw new NotFoundError("Batch not found");
  return batch;
}

export async function getFees({ user, query }) {
  assertCanManageFees(user);
  const instituteId = requireInstituteId(user);

  const [batch, total, feeRows, summaryData] = await Promise.all([
    findBatchByInstitute(query.batchId, instituteId),
    countBatchFees({ batchId: query.batchId, feePeriod: query.feePeriod, search: query.search, status: query.status }),
    listBatchFeesPage({ batchId: query.batchId, feePeriod: query.feePeriod, instituteId, search: query.search, status: query.status, limit: query.limit, offset: query.offset }),
    query.status ? Promise.resolve(null) : query.search
      ? summarizeBatchFees({ batchId: query.batchId, feePeriod: query.feePeriod, search: query.search })
      : summarizeBatchFeesSQL({ batchId: query.batchId, feePeriod: query.feePeriod }),
  ]);

  if (!batch) throw new NotFoundError("Batch not found");

  const summary = query.status
    ? { total, paid: query.status === "paid" ? total : 0, partial: query.status === "partial" ? total : 0, unpaid: query.status === "unpaid" ? total : 0 }
    : summaryData;

  return {
    batch,
    feePeriod: query.feePeriod,
    fees: feeRows,
    pagination: { page: query.page, limit: query.limit, total, totalPages: total > 0 ? Math.ceil(total / query.limit) : 0 },
    summary,
  };
}

export async function setBulkFee({ user, payload }) {
  assertCanManageFees(user);
  const instituteId = requireInstituteId(user);
  await assertBatchExists(payload.batchId, instituteId);

  const students = await listBatchStudentIds(payload.batchId);
  if (students.length === 0) return 0;

  await upsertBulkFees({
    instituteId,
    batchId: payload.batchId,
    feePeriod: payload.feePeriod,
    amount: payload.amount,
    dueDate: payload.dueDate,
    studentIds: students.map((student) => student.studentId),
  });
  return students.length;
}

export async function updateFee({ user, feeId, payload }) {
  assertCanManageFees(user);
  const fee = await findFeeByInstitute(feeId, requireInstituteId(user));
  if (!fee) throw new NotFoundError("Fee record not found");

  const updates = { updatedAt: new Date() };
  if (payload.paidAmount !== undefined) {
    if (payload.paidAmount < 0 || payload.paidAmount > fee.amount) {
      throw new ValidationError("paidAmount must be between 0 and the total amount");
    }
    updates.paidAmount = payload.paidAmount;
    if (payload.status === undefined) {
      updates.status = payload.paidAmount === 0 ? "unpaid" : payload.paidAmount >= fee.amount ? "paid" : "partial";
    }
  }
  if (payload.status !== undefined) {
    if (!["paid", "unpaid", "partial"].includes(payload.status)) {
      throw new ValidationError("status must be paid, unpaid, or partial");
    }
    updates.status = payload.status;
  }
  if (payload.notes !== undefined) updates.notes = payload.notes;

  await updateFeeRecord(feeId, updates);
}

export async function createFee({ user, payload }) {
  assertCanManageFees(user);
  const instituteId = requireInstituteId(user);

  // Validate that both student and batch belong to the calling user's institute (BOLA check)
  const [batch, student] = await Promise.all([
    findBatchByInstitute(payload.batchId, instituteId),
    findStudentByInstitute(payload.studentId, instituteId)
  ]);
  if (!batch || !student) {
    throw new ValidationError("Target student or batch does not belong to your institute");
  }

  try {
    return await createFeeRecord({
      instituteId,
      batchId: payload.batchId,
      studentId: payload.studentId,
      feePeriod: payload.feePeriod,
      amount: payload.amount,
      paidAmount: payload.paidAmount,
      status: payload.status || (payload.paidAmount >= payload.amount ? "paid" : payload.paidAmount > 0 ? "partial" : "unpaid"),
      dueDate: payload.dueDate || null,
      notes: payload.notes || null,
    });
  } catch (err) {
    if (err?.code === "23505" || err?.cause?.code === "23505") {
      throw new ValidationError("A fee record already exists for this student in this batch and fee period");
    }
    throw err;
  }
}
