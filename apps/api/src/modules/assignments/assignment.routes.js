import { Router } from "express";
import { validateUUIDParam } from "../../middleware/validate-uuid.js";

import { authMiddleware } from "../../middleware/auth.js";
import { planGuard } from "../../middleware/plan-guard.js";
import { requireBatchAccess } from "../../middleware/batch-auth.js";
import {
  createAssignment,
  deleteAssignment,
  getAssignmentsByDate,
  saveAssignmentCompletions,
  setAssignmentCompletion,
} from "./assignment.controller.js";

export const assignmentsRouter = Router();
assignmentsRouter.param("batchId", validateUUIDParam);
assignmentsRouter.param("assignmentId", validateUUIDParam);
assignmentsRouter.use(authMiddleware, planGuard("free"));

assignmentsRouter.get("/batches/:batchId", requireBatchAccess, getAssignmentsByDate);
assignmentsRouter.post("/batches/:batchId", requireBatchAccess, createAssignment);
assignmentsRouter.delete("/batches/:batchId/:assignmentId", requireBatchAccess, deleteAssignment);
assignmentsRouter.put(
  "/batches/:batchId/:assignmentId/completions",
  requireBatchAccess,
  saveAssignmentCompletions
);
assignmentsRouter.put(
  "/batches/:batchId/:assignmentId/completion",
  requireBatchAccess,
  setAssignmentCompletion
);
