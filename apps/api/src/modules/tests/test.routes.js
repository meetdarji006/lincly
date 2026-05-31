import { Router } from "express";
import { validateUUIDParam } from "../../middleware/validate-uuid.js";

import { authMiddleware } from "../../middleware/auth.js";
import { planGuard } from "../../middleware/plan-guard.js";
import { requireBatchAccess } from "../../middleware/batch-auth.js";
import { createTest, deleteTest, getTestById, getTestsByBatch, saveTestMarks, getStudentTests } from "./test.controller.js";

export const testsRouter = Router();
testsRouter.param("batchId", validateUUIDParam);
testsRouter.param("testId", validateUUIDParam);
testsRouter.use(authMiddleware, planGuard("free"));

testsRouter.post("/batches/:batchId", requireBatchAccess, createTest);
testsRouter.get("/batches/:batchId", requireBatchAccess, getTestsByBatch);
testsRouter.get("/batches/:batchId/student", requireBatchAccess, getStudentTests);
testsRouter.get("/batches/:batchId/:testId", requireBatchAccess, getTestById);
testsRouter.put("/batches/:batchId/:testId/marks", requireBatchAccess, saveTestMarks);
testsRouter.delete("/batches/:batchId/:testId", requireBatchAccess, deleteTest);
