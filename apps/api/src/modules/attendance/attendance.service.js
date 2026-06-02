import { ValidationError, NotFoundError } from "../../lib/errors.js";
import { requireInstituteId } from "../../lib/tenant.js";
import {
  findAttendanceRecords,
  upsertAttendanceRecords,
  findStudentMonthlyAttendance,
  findAvailableAttendanceMonths,
} from "./attendance.repository.js";
import { serializeAttendanceRecords } from "./attendance.serializer.js";
import { scheduleLeaderboardRecalculation } from "../dashboard/leaderboard/leaderboard.service.js";
import {
  invalidateStudentDashboards,
  invalidateBatchAnalysis,
  invalidateOwnerBatchAnalysis,
  invalidateInstituteDashboards,
} from "../dashboard/dashboard.cache.js";
import { dashboardRepository } from "../dashboard/dashboard.repository.js";
import { notifyAbsentee } from "../../lib/notifications.js";
import { findBatchByInstitute } from "../batches/batch.repository.js";
import { listBatchStudentIds } from "../tests/test.repository.js";
import { logger } from "../../middleware/logger.js";

const MAX_ATTENDANCE_RECORDS = 300;

export async function getAttendance({ user, batchId, date }) {
  const records = await findAttendanceRecords({
    batchId,
    date,
    instituteId: requireInstituteId(user),
  });

  return serializeAttendanceRecords(records);
}

export async function saveAttendance({ user, batchId, date, records }) {
  // FIXED: Extract instituteId once — was called twice (lines 31+33) previously.
  const instituteId = requireInstituteId(user);

  // Validate that the batch belongs to the calling user's institute (BOLA check)
  const batch = await findBatchByInstitute(batchId, instituteId);
  if (!batch) throw new NotFoundError("Batch not found or unauthorized");

  // Guard against excessively large payloads that could cause slow bulk inserts.
  if (records.length > MAX_ATTENDANCE_RECORDS) {
    throw new ValidationError(
      `Cannot save more than ${MAX_ATTENDANCE_RECORDS} attendance records in a single request.`
    );
  }

  // Validate that all student IDs are actually enrolled in this batch (BOLA check)
  const allowedStudentIds = new Set((await listBatchStudentIds(batchId)).map((s) => s.id));
  for (const r of records) {
    if (!allowedStudentIds.has(r.studentId)) {
      throw new ValidationError("One or more students do not belong to this batch");
    }
  }

  await upsertAttendanceRecords({ batchId, date, records, instituteId });

  // Fire-and-forget: Send real-time WhatsApp Absentee alerts to parents in the background
  // notifyAbsentee({ instituteId, instituteName: batch.instituteName ?? batch.name ?? "Your Institute", batchId, date, records }).catch((err) => {
  //   logger.error({ err }, "[AttendanceNotification] Background trigger failed");
  // });

  scheduleLeaderboardRecalculation(batchId, instituteId);

  const studentIds = records.map((r) => r.studentId);
  const userIdMap = await dashboardRepository.findStudentUserIds(studentIds, instituteId);
  invalidateStudentDashboards(userIdMap, instituteId);

  invalidateBatchAnalysis(batchId, instituteId);
  invalidateOwnerBatchAnalysis(instituteId);
  invalidateInstituteDashboards(instituteId);
}

export async function getMonthlyAttendance({ user, month }) {
  const instituteId = requireInstituteId(user);
  const studentRows = await dashboardRepository.findStudentByUserId(user.id, instituteId);
  const student = studentRows[0];
  if (!student) return { stats: { TOTAL: 0, PRESENT: 0, ABSENT: 0 }, records: [], availableMonths: [] };

  const [monthData, availableMonths] = await Promise.all([
    findStudentMonthlyAttendance(student.id, instituteId, month),
    findAvailableAttendanceMonths(student.id, instituteId),
  ]);

  return { ...monthData, availableMonths };
}
