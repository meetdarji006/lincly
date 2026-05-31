import { asyncHandler } from "../../lib/async-handler.js";
import { success } from "../../lib/utils.js";
import { createFee as createFeeService, getFees as getFeesService, setBulkFee as setBulkFeeService, updateFee as updateFeeService } from "./fee.service.js";
import { parseBulkFeeBody, parseCreateFeeBody, parseFeeListQuery, parseUpdateFeeBody } from "./fee.validators.js";
import { auditLog } from "../../lib/audit.js";

export const getFees = asyncHandler(async (req, res) => {
  const result = await getFeesService({ user: req.user, query: parseFeeListQuery(req.query) });
  const message = result.empty ? "No students in batch" : "Fees retrieved";
  const { empty: _empty, ...payload } = result;
  return success(res, payload, message, 200);
});

export const setBulkFee = asyncHandler(async (req, res) => {
  const parsed = parseBulkFeeBody(req.body);
  const count = await setBulkFeeService({ user: req.user, payload: parsed });
  auditLog({
    req,
    action: "fee.bulk_set",
    entityType: "fee",
    entityId: parsed.batchId,
    metadata: {
      batchId: parsed.batchId,
      feePeriod: parsed.feePeriod,
      amount: parsed.amount,
      count,
    },
  });
  return success(res, null, count === 0 ? "No students in batch" : `Fee set for ${count} students`, 200);
});

export const updateFee = asyncHandler(async (req, res) => {
  const payload = parseUpdateFeeBody(req.body);
  await updateFeeService({ user: req.user, feeId: req.params.feeId, payload });
  auditLog({
    req,
    action: "fee.update",
    entityType: "fee",
    entityId: req.params.feeId,
    diff: { after: payload },
  });
  return success(res, null, "Fee updated", 200);
});

export const createFee = asyncHandler(async (req, res) => {
  const payload = parseCreateFeeBody(req.body);
  const fee = await createFeeService({ user: req.user, payload });
  auditLog({
    req,
    action: "fee.create",
    entityType: "fee",
    entityId: fee.id,
    metadata: {
      studentId: fee.studentId,
      batchId: fee.batchId,
      feePeriod: fee.feePeriod,
      amount: fee.amount,
      status: fee.status,
    },
  });
  return success(res, { fee }, "Fee record created", 201);
});
