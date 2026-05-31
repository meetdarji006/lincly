import { db } from "../db/index.js";
import { auditLogs } from "../db/schema/audit-logs.js";
import { logger } from "../middleware/logger.js";

/**
 * Fire-and-forget audit logger.
 *
 * Call this AFTER a mutation succeeds in a controller. It writes the log entry
 * asynchronously and never throws — a logging failure must NEVER break the
 * primary operation.
 *
 * @param {object} opts
 * @param {import('express').Request} opts.req     - Express request (provides user + IP)
 * @param {string}  opts.action      - "<entity>.<verb>"  e.g. "student.create"
 * @param {string}  opts.entityType  - "student" | "teacher" | "batch" | "fee" | ...
 * @param {string}  [opts.entityId]  - UUID of the affected row (omit for bulk ops)
 * @param {object}  [opts.diff]      - { before: {...}, after: {...} } — only changed fields
 * @param {object}  [opts.metadata]  - Human-readable context e.g. { studentName, batchName }
 */
export function auditLog({ req, action, entityType, entityId = null, diff = null, metadata = null }) {
  // Capture synchronously before any async tick so values are stable
  const actor       = req.user;
  const instituteId = actor?.instituteId ?? null;
  const ip          = req.ip ?? req.socket?.remoteAddress ?? null;

  // Non-blocking — intentionally not awaited
  db.insert(auditLogs).values({
    instituteId,
    actorId:    actor?.id    ?? null,
    actorEmail: actor?.email ?? "unknown",
    actorRole:  actor?.role  ?? "unknown",
    action,
    entityType,
    entityId:   entityId ? String(entityId) : null,
    diff,
    metadata,
    ip,
  }).catch((err) => {
    // Log the failure but never surface it to the caller
    logger.error({ err, action, entityType, entityId }, "[Audit] Failed to write audit log entry");
  });
}
