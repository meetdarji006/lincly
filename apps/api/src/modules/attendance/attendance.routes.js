import { Router } from "express";
import { validateUUIDParam } from "../../middleware/validate-uuid.js";

import { authMiddleware } from "../../middleware/auth.js";
import { planGuard } from "../../middleware/plan-guard.js";
import { requireBatchAccess } from "../../middleware/batch-auth.js";
import { roleGuard } from "../../middleware/role-guard.js";
import { getAttendance, saveAttendance, getMonthlyAttendance } from "./attendance.controller.js";

const router = Router();
router.param("batchId", validateUUIDParam);

router.use(authMiddleware, planGuard("free"));
router.get("/monthly", getMonthlyAttendance);
router.get("/:batchId", requireBatchAccess, getAttendance);
router.post("/:batchId", roleGuard("owner", "teacher"), requireBatchAccess, saveAttendance);

export default router;
