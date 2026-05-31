import { pgTable, uuid, integer, decimal, timestamp, index, uniqueIndex } from "drizzle-orm/pg-core";
import { batches } from "./batches.js";
import { students } from "./students.js";

export const studentLeaderboardStats = pgTable(
  "student_leaderboard_stats",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentId: uuid("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
    batchId: uuid("batch_id").notNull().references(() => batches.id, { onDelete: "cascade" }),
    attendanceScore: decimal("attendance_score", { precision: 5, scale: 2 }).notNull().default("0"),
    testScore: decimal("test_score", { precision: 5, scale: 2 }).notNull().default("0"),
    assignmentScore: decimal("assignment_score", { precision: 5, scale: 2 }).notNull().default("0"),
    compositeScore: decimal("composite_score", { precision: 5, scale: 2 }).notNull().default("0"),
    rank: integer("rank").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_leaderboard_student_batch").on(table.studentId, table.batchId),
    index("idx_leaderboard_batch_rank").on(table.batchId, table.rank),
    index("idx_leaderboard_batch_composite").on(table.batchId, table.compositeScore),
  ]
);
