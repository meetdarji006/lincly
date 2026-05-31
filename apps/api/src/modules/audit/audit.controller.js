import { asyncHandler } from "../../lib/async-handler.js";
import { success } from "../../lib/utils.js";
import { getAuditLogs } from "./audit.service.js";

export const listAuditLogs = asyncHandler(async (req, res) => {
  const result = await getAuditLogs({ user: req.user, query: req.query });
  return success(res, result, "Audit logs retrieved successfully", 200);
});
