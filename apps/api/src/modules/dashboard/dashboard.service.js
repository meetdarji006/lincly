// Barrel file — assembles dashboardService from domain service modules.
// All existing imports (`import { dashboardService } from "./dashboard.service.js"`)
// continue to work unchanged.

import { studentDashboardService } from "./student/student.service.js";
import { batchDashboardService } from "./batch/batch.service.js";
import { teacherDashboardService } from "./teacher/teacher.service.js";
import { ownerDashboardService } from "./owner/owner.service.js";

export const dashboardService = {
  // ── Student Endpoints ──
  getStudentOverview: studentDashboardService.getStudentOverview.bind(studentDashboardService),
  getStudentLedger: studentDashboardService.getStudentLedger.bind(studentDashboardService),
  getStudentTestPerformance: studentDashboardService.getStudentTestPerformance.bind(studentDashboardService),
  getStudentLeaderboard: studentDashboardService.getStudentLeaderboard.bind(studentDashboardService),
  getStudentPerformance: studentDashboardService.getStudentPerformance.bind(studentDashboardService),

  // ── Batch Analysis Endpoints ──
  getBatchOverview: batchDashboardService.getBatchOverview.bind(batchDashboardService),
  getBatchAttendance: batchDashboardService.getBatchAttendance.bind(batchDashboardService),
  getBatchPerformance: batchDashboardService.getBatchPerformance.bind(batchDashboardService),
  getBatchAssignments: batchDashboardService.getBatchAssignments.bind(batchDashboardService),
  getBatchTeachers: batchDashboardService.getBatchTeachers.bind(batchDashboardService),
  getBatchLeaderboard: batchDashboardService.getBatchLeaderboard.bind(batchDashboardService),

  // ── Teacher Dashboard Endpoints ──
  getTeacherOverview: teacherDashboardService.getTeacherOverview.bind(teacherDashboardService),
  getTeacherBatches: teacherDashboardService.getTeacherBatches.bind(teacherDashboardService),

  // ── Owner Dashboard Endpoints ──
  getOwnerOverview: ownerDashboardService.getOwnerOverview.bind(ownerDashboardService),
  getOwnerBatches: ownerDashboardService.getOwnerBatches.bind(ownerDashboardService),
  getOwnerDashboard: ownerDashboardService.getOwnerDashboard.bind(ownerDashboardService),
};
