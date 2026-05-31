import { pgTable, uuid, date, varchar, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";
import { batches } from "./batches.js";
import { students } from "./students.js";
import { institutes } from "./institutes.js";

// ─── Attendance ───
export const attendance = pgTable("attendance", {
  id: uuid("id").primaryKey().defaultRandom(),
  instituteId: uuid("institute_id").notNull().references(() => institutes.id, { onDelete: "cascade" }),
  batchId: uuid("batch_id").notNull().references(() => batches.id, { onDelete: "cascade" }),
  studentId: uuid("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  status: varchar("status", { length: 20 }).notNull(), // 'present' | 'absent'

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  // Unique constraint: one record per student per batch per day
  uniqueIndex("uq_attendance").on(table.batchId, table.studentId, table.date),
  // Speeds up getAttendance reads (batch + date + institute filter)
  index("idx_attendance_batch_date").on(table.batchId, table.date, table.instituteId),
  // CRITICAL: student dashboard first query — filter attendance by studentId + instituteId
  index("idx_attendance_student_id").on(table.studentId, table.instituteId),
  // CRITICAL: leaderboard query — reads all attendance for a batch
  index("idx_attendance_batch_institute").on(table.batchId, table.instituteId),
  // Performance: composite index for dashboard queries
  index("idx_attendance_batch_student").on(table.batchId, table.studentId, table.instituteId, table.status),
  // Performance: date-based queries
  index("idx_attendance_date").on(table.date.desc()),
  // Performance: recent attendance by student for dashboard
  index("idx_attendance_student_date").on(table.studentId, table.date),
]);
