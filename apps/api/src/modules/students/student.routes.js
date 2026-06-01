import { Router } from "express";
import { validateUUIDParam } from "../../middleware/validate-uuid.js";

import { authMiddleware } from "../../middleware/auth.js";
import { planGuard } from "../../middleware/plan-guard.js";
import { requireBatchAccess } from "../../middleware/batch-auth.js";
import { roleGuard } from "../../middleware/role-guard.js";
import { createStudent, getStudents, updateStudent, getBatchStudents, getPendingStudents, approveStudentRequest, rejectStudentRequest, deleteStudentHandler } from "./student.controller.js";

export const studentRouter = Router();
studentRouter.param("batchId", validateUUIDParam);
studentRouter.param("studentId", validateUUIDParam);
studentRouter.use(authMiddleware, planGuard("free"));

studentRouter.post("/", roleGuard("owner"), createStudent);
studentRouter.get("/", roleGuard("owner", "teacher"), getStudents);
studentRouter.get("/pending", roleGuard("owner"), getPendingStudents);
studentRouter.post("/:studentId/approve", roleGuard("owner"), approveStudentRequest);
studentRouter.post("/:studentId/reject", roleGuard("owner"), rejectStudentRequest);
studentRouter.get("/batches/:batchId", requireBatchAccess, getBatchStudents);
studentRouter.patch("/:studentId", roleGuard("owner"), updateStudent);
studentRouter.delete("/:studentId", roleGuard("owner"), deleteStudentHandler);
