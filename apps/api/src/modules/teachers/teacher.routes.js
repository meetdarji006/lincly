import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.js";
import { planGuard } from "../../middleware/plan-guard.js";
import { roleGuard } from "../../middleware/role-guard.js";
import { createTeacher, getTeachers } from "./teacher.controller.js";

export const teacherRouter = Router();
teacherRouter.use(authMiddleware, planGuard("free"));

teacherRouter.post("/", roleGuard("owner"), createTeacher);
teacherRouter.get("/", roleGuard("owner"), getTeachers);
