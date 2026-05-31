import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.js";
import { planGuard } from "../../middleware/plan-guard.js";
import { roleGuard } from "../../middleware/role-guard.js";
import { listAuditLogs } from "./audit.controller.js";

export const auditRouter = Router();

auditRouter.use(authMiddleware, planGuard("free"));

// Only institute owners can read audit logs
auditRouter.get("/", roleGuard("owner"), listAuditLogs);
