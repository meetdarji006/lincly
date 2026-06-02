import { Router } from "express";
import { validateUUIDParam } from "../../middleware/validate-uuid.js";

import { authMiddleware } from "../../middleware/auth.js";
import { planGuard } from "../../middleware/plan-guard.js";
import { requireBatchAccess } from "../../middleware/batch-auth.js";
import { roleGuard } from "../../middleware/role-guard.js";
import {
  assignStudents,
  assignSubject,
  assignTeachers,
  createAndAssignStudent,
  createAndAssignTeacher,
  createBatch,
  getBatchById,
  getBatches,
  removeStudentFromBatch,
  removeSubjectFromBatch,
  removeTeacherFromBatch,
  updateBatch,
  updateSubject,
} from "./batch.controller.js";

export const batchRouter = Router();
batchRouter.param("batchId", validateUUIDParam);
batchRouter.param("studentId", validateUUIDParam);
batchRouter.param("teacherId", validateUUIDParam);
batchRouter.param("subjectId", validateUUIDParam);
batchRouter.use(authMiddleware, planGuard("free"));

batchRouter.post("/", roleGuard("owner"), createBatch);
batchRouter.patch("/:batchId", roleGuard("owner"), updateBatch);
// HIGH-01 FIX: explicit role guard — students must not call the batch list endpoint
batchRouter.get("/", roleGuard("owner", "teacher"), getBatches);
batchRouter.get("/:batchId", requireBatchAccess, getBatchById);
batchRouter.post("/:batchId/students", roleGuard("owner"), assignStudents);
batchRouter.post("/:batchId/teachers", roleGuard("owner"), assignTeachers);
batchRouter.delete("/:batchId/students/:studentId", roleGuard("owner"), removeStudentFromBatch);
batchRouter.delete("/:batchId/teachers/:teacherId", roleGuard("owner", "admin"), removeTeacherFromBatch);
batchRouter.post("/:batchId/students/create", roleGuard("owner"), createAndAssignStudent);
batchRouter.post("/:batchId/teachers/create", roleGuard("owner"), createAndAssignTeacher);

// Subject Routes
batchRouter.post("/:batchId/subjects", roleGuard("owner", "admin"), assignSubject);
batchRouter.put("/:batchId/subjects/:subjectId", roleGuard("owner", "admin"), updateSubject);
batchRouter.delete("/:batchId/subjects/:subjectId", roleGuard("owner", "admin"), removeSubjectFromBatch);
