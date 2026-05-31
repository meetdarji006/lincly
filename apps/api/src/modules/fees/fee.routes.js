import { Router } from "express";
import { validateUUIDParam } from "../../middleware/validate-uuid.js";

import { authMiddleware } from "../../middleware/auth.js";
import { planGuard } from "../../middleware/plan-guard.js";
import { roleGuard } from "../../middleware/role-guard.js";
import { createFee, getFees, setBulkFee, updateFee } from "./fee.controller.js";

export const feesRouter = Router();
feesRouter.param("feeId", validateUUIDParam);
feesRouter.use(authMiddleware, planGuard("free"));

// HIGH-02 FIX: all fee routes are owner-only. Previously no roleGuard existed at
// the route layer (only service-level assertCanManageFees). Adding it here means
// students/teachers get a clear 403 without reaching the service layer.
feesRouter.get("/",         roleGuard("owner"), getFees);
feesRouter.post("/",        roleGuard("owner"), createFee);
feesRouter.post("/bulk",    roleGuard("owner"), setBulkFee);
feesRouter.patch("/:feeId", roleGuard("owner"), updateFee);
