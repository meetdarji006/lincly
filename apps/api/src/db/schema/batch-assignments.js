import {
  pgTable,
  uuid,
  date,
  varchar,
  text,
  timestamp,
  boolean,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { batches, batchSubjects } from "./batches.js";
import { students } from "./students.js";
import { institutes } from "./institutes.js";
import { users } from "./users.js";

export const batchAssignments = pgTable(
  "batch_assignments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    instituteId: uuid("institute_id")
      .notNull()
      .references(() => institutes.id, { onDelete: "cascade" }),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => batches.id, { onDelete: "cascade" }),
    batchSubjectId: uuid("batch_subject_id")
      .notNull()
      .references(() => batchSubjects.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    dueDate: date("due_date").notNull(),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_batch_assignment_subject_date_title").on(
      table.batchSubjectId,
      table.dueDate,
      table.title
    ),
    index("idx_batch_assignments_batch_date").on(table.batchId, table.dueDate),
    // Fix #6: composite index for findBatchAssignments(batchIds, instituteId) — previously seq-scanned
    index("idx_batch_assignments_batch_institute").on(table.batchId, table.instituteId),
  ]
);

export const batchAssignmentCompletions = pgTable(
  "batch_assignment_completions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => batchAssignments.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    isDone: boolean("is_done").notNull().default(false),

    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_assignment_student").on(table.assignmentId, table.studentId),
    index("idx_assignment_completion_assignment").on(table.assignmentId),
    // CRITICAL: student dashboard filters completions by studentId
    index("idx_assignment_completion_student").on(table.studentId),
  ]
);
