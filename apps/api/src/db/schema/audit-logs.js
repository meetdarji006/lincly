import { pgTable, uuid, varchar, jsonb, timestamp, index } from "drizzle-orm/pg-core";
import { institutes } from "./institutes.js";
import { users } from "./users.js";

/**
 * Immutable audit trail — one row per mutation across the entire system.
 * Written fire-and-forget; never blocks the primary operation.
 * Scoped strictly per institute — owners can only read their own institute's logs.
 */
export const auditLogs = pgTable("audit_logs", {
  id:          uuid("id").primaryKey().defaultRandom(),

  // ── Tenant scope ──
  instituteId: uuid("institute_id")
                 .references(() => institutes.id, { onDelete: "cascade" }),

  // ── Who did it ──
  actorId:     uuid("actor_id")
                 .references(() => users.id, { onDelete: "set null" }),
  actorEmail:  varchar("actor_email", { length: 255 }).notNull(), // snapshot — survives user deletion
  actorRole:   varchar("actor_role",  { length: 30  }).notNull(),

  // ── What happened ──
  // Convention: "<entity>.<verb>" e.g. "student.create", "fee.update", "batch.student.remove"
  action:      varchar("action",      { length: 60  }).notNull(),
  entityType:  varchar("entity_type", { length: 50  }).notNull(), // "student" | "batch" | "fee" | ...
  entityId:    varchar("entity_id",   { length: 255 }),           // UUID of affected row (null for bulk)

  // ── Change detail ──
  // Lightweight diff: { before: { field: oldVal }, after: { field: newVal } }
  // null for creates (no "before") and deletes (no "after")
  diff:        jsonb("diff"),

  // Extra context that makes the log human-readable without joins
  // e.g. { studentName: "Ravi Kumar", batchName: "JEE 2025", count: 32 }
  metadata:    jsonb("metadata"),

  // ── Request context ──
  ip:          varchar("ip", { length: 45 }), // IPv4 (15) or IPv6 (45)

  createdAt:   timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  // Primary query: owner lists all events for their institute, newest first
  index("idx_audit_institute_created").on(table.instituteId, table.createdAt),
  // Filter by entity type (e.g. show only fee events)
  index("idx_audit_institute_entity").on(table.instituteId, table.entityType, table.createdAt),
  // Filter by who acted
  index("idx_audit_institute_actor").on(table.instituteId, table.actorId, table.createdAt),
]);
