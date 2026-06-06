import { Router } from "express";
import { validateUUIDParam } from "../../middleware/validate-uuid.js";

import { authMiddleware } from "../../middleware/auth.js";
import { planGuard }     from "../../middleware/plan-guard.js";
import { requireBatchAccess } from "../../middleware/batch-auth.js";
import {
  getStudentOverview, getStudentLedger, getStudentTestPerformance, getStudentLeaderboard,
  getStudentPerformance,
  getBatchOverview, getBatchAttendance, getBatchPerformance, getBatchAssignments, getBatchTeachers, getBatchLeaderboard,
  getTeacherOverview, getTeacherBatches,
  getOwnerOverview, getOwnerBatches, getOwnerDashboard,
} from "./dashboard.controller.js";

export const dashboardRouter = Router();
dashboardRouter.param("studentId", validateUUIDParam);
dashboardRouter.param("batchId", validateUUIDParam);

dashboardRouter.use(authMiddleware);

const generalPlanGuard = planGuard("free");

// Student dashboard
dashboardRouter.get("/student/overview",          generalPlanGuard, getStudentOverview);
dashboardRouter.get("/student/ledger",            generalPlanGuard, getStudentLedger);
dashboardRouter.get("/student/test-performance",   generalPlanGuard, getStudentTestPerformance);
dashboardRouter.get("/student/leaderboard",       generalPlanGuard, getStudentLeaderboard);
dashboardRouter.get("/student/:studentId",         generalPlanGuard, getStudentPerformance);

// Teacher dashboard
dashboardRouter.get("/teacher/overview",          generalPlanGuard, getTeacherOverview);
dashboardRouter.get("/teacher/batches",           generalPlanGuard, getTeacherBatches);

// Owner dashboard — requires at least the Free plan (all registered owners have at least Free)
const ownerPlanGuard = planGuard("free");
dashboardRouter.get("/owner",          ownerPlanGuard, getOwnerDashboard);
dashboardRouter.get("/owner/overview", ownerPlanGuard, getOwnerOverview);
dashboardRouter.get("/owner/batches",  ownerPlanGuard, getOwnerBatches);

// Batch analysis — requireBatchAccess enforces institute + enrollment (P0-02)
dashboardRouter.get("/batch/:batchId/overview",    generalPlanGuard, requireBatchAccess, getBatchOverview);
dashboardRouter.get("/batch/:batchId/attendance",  generalPlanGuard, requireBatchAccess, getBatchAttendance);
dashboardRouter.get("/batch/:batchId/performance", generalPlanGuard, requireBatchAccess, getBatchPerformance);
dashboardRouter.get("/batch/:batchId/assignments", generalPlanGuard, requireBatchAccess, getBatchAssignments);
dashboardRouter.get("/batch/:batchId/teachers",    generalPlanGuard, requireBatchAccess, getBatchTeachers);
dashboardRouter.get("/batch/:batchId/leaderboard", generalPlanGuard, requireBatchAccess, getBatchLeaderboard);
