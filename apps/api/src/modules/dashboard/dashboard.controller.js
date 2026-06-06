import { asyncHandler } from "../../lib/async-handler.js";
import { success } from "../../lib/utils.js";
import { dashboardService } from "./dashboard.service.js";

export const getStudentOverview = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const instituteId = req.user.instituteId;

  const data = await dashboardService.getStudentOverview(userId, instituteId);
  return success(res, data, "Student overview retrieved", 200);
});

export const getStudentLedger = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const instituteId = req.user.instituteId;

  const data = await dashboardService.getStudentLedger(userId, instituteId);
  return success(res, data, "Student attendance ledger retrieved", 200);
});

export const getStudentTestPerformance = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const instituteId = req.user.instituteId;

  const data = await dashboardService.getStudentTestPerformance(userId, instituteId);
  return success(res, data, "Student test performance retrieved", 200);
});

export const getStudentLeaderboard = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const instituteId = req.user.instituteId;

  const data = await dashboardService.getStudentLeaderboard(userId, instituteId);
  return success(res, data, "Student leaderboard retrieved", 200);
});

export const getStudentPerformance = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const instituteId = req.user.instituteId;
  const role = req.user.role;
  const userId = req.user.id;

  const responseData = await dashboardService.getStudentPerformance(studentId, instituteId, role, userId);
  return success(res, responseData, "Student performance retrieved", 200);
});

// ── Batch Analysis ──

export const getBatchOverview = asyncHandler(async (req, res) => {
  const { batchId } = req.params;
  const instituteId = req.user.instituteId;

  const data = await dashboardService.getBatchOverview(batchId, instituteId);
  return success(res, data, "Batch overview retrieved", 200);
});

export const getBatchAttendance = asyncHandler(async (req, res) => {
  const { batchId } = req.params;
  const instituteId = req.user.instituteId;

  const data = await dashboardService.getBatchAttendance(batchId, instituteId);
  return success(res, data, "Batch attendance retrieved", 200);
});

export const getBatchPerformance = asyncHandler(async (req, res) => {
  const { batchId } = req.params;
  const instituteId = req.user.instituteId;

  const data = await dashboardService.getBatchPerformance(batchId, instituteId);
  return success(res, data, "Batch performance retrieved", 200);
});

export const getBatchAssignments = asyncHandler(async (req, res) => {
  const { batchId } = req.params;
  const instituteId = req.user.instituteId;

  const data = await dashboardService.getBatchAssignments(batchId, instituteId);
  return success(res, data, "Batch assignments retrieved", 200);
});

export const getBatchTeachers = asyncHandler(async (req, res) => {
  const { batchId } = req.params;
  const instituteId = req.user.instituteId;

  const data = await dashboardService.getBatchTeachers(batchId, instituteId);
  return success(res, data, "Batch teachers retrieved", 200);
});

export const getBatchLeaderboard = asyncHandler(async (req, res) => {
  const { batchId } = req.params;

  const data = await dashboardService.getBatchLeaderboard(batchId);
  return success(res, data, "Batch leaderboard retrieved", 200);
});

// ── Teacher Dashboard ──

export const getTeacherOverview = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const instituteId = req.user.instituteId;

  const data = await dashboardService.getTeacherOverview(userId, instituteId);
  return success(res, data, "Teacher overview retrieved", 200);
});

export const getTeacherBatches = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const instituteId = req.user.instituteId;

  const data = await dashboardService.getTeacherBatches(userId, instituteId);
  return success(res, data, "Teacher batches retrieved", 200);
});

// ── Owner Dashboard ──

export const getOwnerOverview = asyncHandler(async (req, res) => {
  const instituteId = req.user.instituteId;
  const role = req.user.role;

  const data = await dashboardService.getOwnerOverview(instituteId, role);
  return success(res, data, "Owner overview retrieved", 200);
});

export const getOwnerBatches = asyncHandler(async (req, res) => {
  const instituteId = req.user.instituteId;
  const role = req.user.role;

  const data = await dashboardService.getOwnerBatches(instituteId, role);
  return success(res, data, "Owner batches retrieved", 200);
});

export const getOwnerDashboard = asyncHandler(async (req, res) => {
  const instituteId = req.user.instituteId;
  const role = req.user.role;

  const data = await dashboardService.getOwnerDashboard(instituteId, role);
  return success(res, data, "Owner dashboard retrieved", 200);
});
