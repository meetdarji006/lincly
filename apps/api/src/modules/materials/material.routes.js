import { Router } from "express";
import { validateUUIDParam } from "../../middleware/validate-uuid.js";

import { authMiddleware } from "../../middleware/auth.js";
import { planGuard } from "../../middleware/plan-guard.js";
import { requireBatchAccess } from "../../middleware/batch-auth.js";
import { uploadSingle } from "../../middleware/upload.js";
import { deleteMaterial, getMaterials, uploadMaterial } from "./material.controller.js";

export const materialsRouter = Router();
materialsRouter.param("batchId", validateUUIDParam);
materialsRouter.param("materialId", validateUUIDParam);
materialsRouter.use(authMiddleware, planGuard("free"));

materialsRouter.get("/batches/:batchId", requireBatchAccess, getMaterials);
materialsRouter.post("/batches/:batchId", requireBatchAccess, uploadSingle, uploadMaterial);
materialsRouter.delete("/batches/:batchId/:materialId", requireBatchAccess, deleteMaterial);
