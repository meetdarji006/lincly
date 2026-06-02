import cron from "node-cron";
import { dashboardRepository } from "./dashboard.repository.js";
import { leaderboardScheduler } from "./leaderboard/leaderboard.service.js";

import { sql, lt } from "drizzle-orm";
import { db } from "../../db/index.js";
import { otpVerifications, refreshTokens } from "../../db/schema/index.js";
import { logger } from "../../middleware/logger.js";
import { cleanGhostUsers } from "../payments/payment.repository.js";
import {
  runWeeklyReportForAllInstitutes,
  getPreviousWeekRange,
} from "../../lib/notifications.js";
import { env } from "../../config/env.js";

const JOBS = [];
const CRON_LOCK_ID          = 848924; // Unique integer for MV refresh job
const OTP_CLEANUP_LOCK_ID   = 848925; // Unique integer for OTP cleanup job
const WEEKLY_REPORT_LOCK_ID = 848926; // Unique integer for weekly report job

export function registerDashboardCron() {
  // Job 1: Refresh batch dashboard summary materialized view every 15 minutes
  JOBS.push(
    cron.schedule("*/15 * * * *", async () => {
      // Use PostgreSQL advisory lock to ensure only one instance runs the refresh.
      // This is crucial for multi-instance deployments (e.g. PM2 cluster, K8s).
      try {
        const result = await db.execute(
          sql`SELECT pg_try_advisory_lock(${CRON_LOCK_ID}) as acquired`
        );
        const acquired = result.rows?.[0]?.acquired ?? result[0]?.acquired;
        
        if (!acquired) {
          // Another instance is already running the refresh.
          return;
        }

        logger.info("[Cron] Refreshing batch_dashboard_summary MV...");
        await db.execute(sql`SET LOCAL statement_timeout = '120000'`);
        await dashboardRepository.refreshBatchDashboardSummary();
        logger.info("[Cron] MV refresh complete.");
      } catch (err) {
        logger.error({ err }, "[Cron] MV refresh failed");
      } finally {
        // Always release the lock, even if the refresh failed.
        await db.execute(sql`SELECT pg_advisory_unlock(${CRON_LOCK_ID})`).catch(() => {});
      }
    })
  );

  // Job 2: Hourly maintenance — clean up expired OTPs, refresh tokens, and ghost users
  JOBS.push(
    cron.schedule("0 * * * *", async () => {
      try {
        const result = await db.execute(
          sql`SELECT pg_try_advisory_lock(${OTP_CLEANUP_LOCK_ID}) as acquired`
        );
        const acquired = result.rows?.[0]?.acquired ?? result[0]?.acquired;
        
        if (!acquired) {
          // Another instance is already running the cleanup.
          return;
        }

        // ── OTP cleanup ────────────────────────────────────────────────────
        logger.info("[Cron] Cleaning up expired OTPs older than 24 hours...");
        const otpCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const { rowCount: otpDeleted } = await db
          .delete(otpVerifications)
          .where(lt(otpVerifications.expiresAt, otpCutoff));
        logger.info({ deleted: otpDeleted ?? 0 }, "[Cron] Expired OTP cleanup complete.");

        // ── Refresh token cleanup (M-08 fix) ───────────────────────────────
        // Without this, expired tokens accumulate indefinitely in refresh_tokens.
        logger.info("[Cron] Cleaning up expired refresh tokens...");
        const { rowCount: tokensDeleted } = await db
          .delete(refreshTokens)
          .where(lt(refreshTokens.expiresAt, new Date()));
        logger.info({ deleted: tokensDeleted ?? 0 }, "[Cron] Expired refresh token cleanup complete.");

        // ── Ghost user cleanup (C-03 fix) ──────────────────────────────────
        // Deletes isActive=false owner accounts older than 2 hours with no
        // active subscription — these are abandoned guest checkout sessions.
        logger.info("[Cron] Cleaning up abandoned checkout ghost users...");
        const ghostsDeleted = await cleanGhostUsers();
        logger.info({ deleted: ghostsDeleted }, "[Cron] Ghost user cleanup complete.");

      } catch (err) {
        logger.error({ err }, "[Cron] Hourly maintenance job failed");
      } finally {
        await db.execute(sql`SELECT pg_advisory_unlock(${OTP_CLEANUP_LOCK_ID})`).catch(() => {});
      }
    })
  );

  // ─── Job 3: Weekly Attendance Report — WhatsApp to parents ───────────────
  //
  // Default schedule: Every Sunday at 08:00 AM (server local time).
  // Override via env:
  //   WEEKLY_REPORT_CRON   — full cron expression (5 fields)
  //                          e.g. "0 8 * * 0"  = Sunday 8 AM  (default)
  //                               "0 8 * * 1"  = Monday 8 AM
  //                               "0 20 * * 5" = Friday 8 PM
  //
  // Only fires if WHATSAPP_NOTIFICATIONS_ENABLED=true in .env.
  //
  const weeklyReportCron = env.WEEKLY_REPORT_CRON || "0 8 * * 0"; // Sun 08:00 AM

  if (cron.validate(weeklyReportCron)) {
    /*
    JOBS.push(
      cron.schedule(weeklyReportCron, async () => {
        try {
          // Advisory lock — prevent duplicate runs in multi-process deployments
          const result = await db.execute(
            sql`SELECT pg_try_advisory_lock(${WEEKLY_REPORT_LOCK_ID}) as acquired`
          );
          const acquired = result.rows?.[0]?.acquired ?? result[0]?.acquired;

          if (!acquired) {
            logger.info("[Cron] Weekly report already running on another instance, skipping.");
            return;
          }

          logger.info({ schedule: weeklyReportCron }, "[Cron] Starting weekly attendance report...");

          const dateRange = getPreviousWeekRange();
          await runWeeklyReportForAllInstitutes(dateRange);

          logger.info("[Cron] Weekly attendance report complete.");
        } catch (err) {
          logger.error({ err }, "[Cron] Weekly report failed");
        } finally {
          await db.execute(sql`SELECT pg_advisory_unlock(${WEEKLY_REPORT_LOCK_ID})`).catch(() => {});
        }
      })
    );
    */
    logger.info({ schedule: weeklyReportCron }, "[Cron] Weekly attendance report job is currently DISABLED by admin.");
  } else {
    logger.warn(
      { weeklyReportCron },
      "[Cron] Invalid WEEKLY_REPORT_CRON expression — weekly report job NOT registered."
    );
  }

  logger.info(`[Cron] Registered ${JOBS.length} periodic jobs.`);
}

export function stopDashboardCron() {
  for (const job of JOBS) {
    job.stop();
  }
  JOBS.length = 0;
  leaderboardScheduler.shutdown();
}

