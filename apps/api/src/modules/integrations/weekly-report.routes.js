import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.js";
import { roleGuard }     from "../../middleware/role-guard.js";
import { planGuard }     from "../../middleware/plan-guard.js";
import { asyncHandler }  from "../../lib/async-handler.js";
import { success }       from "../../lib/utils.js";
import { ValidationError } from "../../lib/errors.js";
import {
  sendWeeklyReportForInstitute,
  getPreviousWeekRange,
  getCurrentWeekRange,
} from "../../lib/notifications.js";
import { findInstituteById } from "../institutes/institute.repository.js";

export const weeklyReportRouter = Router();

// All routes: owner only (no plan guard — available to all paid owners)
weeklyReportRouter.use(authMiddleware, roleGuard("owner"));

/**
 * POST /api/notifications/weekly-report/send
 * Manually trigger the weekly attendance report for the caller's institute.
 *
 * Body (optional):
 *   { startDate: "YYYY-MM-DD", endDate: "YYYY-MM-DD" }
 *   Omit body to default to the previous week (Mon–Sun).
 *
 * Use `period: "current"` in body to send stats for the current week so far.
 */
weeklyReportRouter.post(
  "/send",
  planGuard("pro"),
  asyncHandler(async (req, res) => {
    const { instituteId } = req.user;
    if (!instituteId) throw new ValidationError("No institute linked to this account.");

    const institute = await findInstituteById(instituteId);
    if (!institute) throw new ValidationError("Institute not found.");

    // Resolve date range
    let dateRange;
    if (req.body?.startDate && req.body?.endDate) {
      // Custom range provided by caller
      const { startDate, endDate } = req.body;
      if (startDate > endDate) throw new ValidationError("startDate must be before endDate.");
      dateRange = { startDate, endDate };
    } else if (req.body?.period === "current") {
      dateRange = getCurrentWeekRange();
    } else {
      dateRange = getPreviousWeekRange();
    }

    const result = await sendWeeklyReportForInstitute({
      instituteId,
      instituteName: institute.name,
      startDate:     dateRange.startDate,
      endDate:       dateRange.endDate,
    });

    return success(res, {
      ...result,
      period: dateRange,
    }, `Weekly report sent: ${result.sent} messages dispatched, ${result.skipped} skipped.`);
  })
);

/**
 * GET /api/notifications/weekly-report/preview
 * Returns the date range that the next scheduled run will cover (previous week).
 * Also shows current week range.
 */
weeklyReportRouter.get(
  "/preview",
  asyncHandler(async (_req, res) => {
    return success(res, {
      previousWeek: getPreviousWeekRange(),
      currentWeek:  getCurrentWeekRange(),
    }, "Preview date ranges");
  })
);
