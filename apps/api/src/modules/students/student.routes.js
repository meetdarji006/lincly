import { Router } from "express";
import { validateUUIDParam } from "../../middleware/validate-uuid.js";

import { authMiddleware } from "../../middleware/auth.js";
import { planGuard } from "../../middleware/plan-guard.js";
import { requireBatchAccess } from "../../middleware/batch-auth.js";
import { roleGuard } from "../../middleware/role-guard.js";
import { createStudent, getStudents, updateStudent, getBatchStudents } from "./student.controller.js";

export const studentRouter = Router();
studentRouter.param("batchId", validateUUIDParam);
studentRouter.param("studentId", validateUUIDParam);
studentRouter.use(authMiddleware, planGuard("free"));

studentRouter.post("/", roleGuard("owner"), createStudent);
studentRouter.get("/", roleGuard("owner", "teacher"), getStudents);
studentRouter.get("/batches/:batchId", requireBatchAccess, getBatchStudents);
studentRouter.patch("/:studentId", roleGuard("owner"), updateStudent);
