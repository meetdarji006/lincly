import { asyncHandler } from "../../lib/async-handler.js";
import { success } from "../../lib/utils.js";
import { getAttendance as getAttendanceService, saveAttendance as saveAttendanceService, getMonthlyAttendance as getMonthlyAttendanceService } from "./attendance.service.js";
import { parseAttendanceQuery, parseSaveAttendanceBody, parseMonthlyAttendanceQuery } from "./attendance.validators.js";
import { auditLog } from "../../lib/audit.js";

export const getAttendance = asyncHandler(async (req, res) => {
  const result = await getAttendanceService({
    user: req.user,
    ...parseAttendanceQuery(req.params, req.query),
  });
  return success(res, result, "Attendance retrieved successfully", 200);
});

export const saveAttendance = asyncHandler(async (req, res) => {
  const parsed = parseSaveAttendanceBody(req.params, req.body);
  await saveAttendanceService({ user: req.user, ...parsed });
  auditLog({
    req,
    action: "attendance.save",
    entityType: "attendance",
    entityId: parsed.batchId,
    metadata: {
      batchId: parsed.batchId,
      date: parsed.date,
      count: Array.isArray(parsed.records) ? parsed.records.length : undefined,
    },
  });
  return success(res, null, "Attendance saved successfully", 200);
});

export const getMonthlyAttendance = asyncHandler(async (req, res) => {
  const result = await getMonthlyAttendanceService({
    user: req.user,
    ...parseMonthlyAttendanceQuery(req.query),
  });
  return success(res, result, "Monthly attendance retrieved successfully", 200);
});
