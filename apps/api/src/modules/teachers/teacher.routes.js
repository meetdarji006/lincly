import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.js";
import { planGuard } from "../../middleware/plan-guard.js";
import { roleGuard } from "../../middleware/role-guard.js";
import { createTeacher, getTeachers, updateTeacher, deleteTeacher } from "./teacher.controller.js";
import { validateUUIDParam } from "../../middleware/validate-uuid.js";

export const teacherRouter = Router();
teacherRouter.use(authMiddleware, planGuard("free"));
teacherRouter.param("teacherId", validateUUIDParam);

teacherRouter.post("/", roleGuard("owner"), createTeacher);
teacherRouter.get("/", roleGuard("owner"), getTeachers);
teacherRouter.put("/:teacherId", roleGuard("owner"), updateTeacher);
teacherRouter.delete("/:teacherId", roleGuard("owner"), deleteTeacher);
