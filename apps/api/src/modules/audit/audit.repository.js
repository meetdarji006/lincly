import { db } from "../../db/index.js";
import { auditLogs } from "../../db/schema/audit-logs.js";
import { users } from "../../db/schema/users.js";
import { and, eq, gte, lte, desc, count } from "drizzle-orm";

/**
 * @param {object} opts
 * @param {string}  opts.instituteId
 * @param {string}  [opts.entityType]
 * @param {string}  [opts.actorId]
 * @param {string}  [opts.action]
 * @param {Date}    [opts.from]
 * @param {Date}    [opts.to]
 * @param {number}  opts.limit
 * @param {number}  opts.offset
 */
export async function listAuditLogs({ instituteId, entityType, actorId, action, from, to, limit, offset }) {
  const conditions = [eq(auditLogs.instituteId, instituteId)];
  if (entityType) conditions.push(eq(auditLogs.entityType, entityType));
  if (actorId)    conditions.push(eq(auditLogs.actorId,    actorId));
  if (action)     conditions.push(eq(auditLogs.action,     action));
  if (from)       conditions.push(gte(auditLogs.createdAt, from));
  if (to)         conditions.push(lte(auditLogs.createdAt, to));

  const where = and(...conditions);

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id:         auditLogs.id,
        action:     auditLogs.action,
        entityType: auditLogs.entityType,
        entityId:   auditLogs.entityId,
        diff:       auditLogs.diff,
        metadata:   auditLogs.metadata,
        ip:         auditLogs.ip,
        createdAt:  auditLogs.createdAt,
        actorId:    auditLogs.actorId,
        actorEmail: auditLogs.actorEmail,
        actorRole:  auditLogs.actorRole,
      })
      .from(auditLogs)
      .where(where)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit)
      .offset(offset),

    db
      .select({ total: count() })
      .from(auditLogs)
      .where(where),
  ]);

  return { rows, total: Number(total) };
}
