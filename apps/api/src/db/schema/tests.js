import { pgTable, uuid, varchar, timestamp, integer, uniqueIndex, text, index } from "drizzle-orm/pg-core";
import { batches } from "./batches.js";
import { students } from "./students.js";

export const tests = pgTable("tests", {
  id: uuid("id").primaryKey().defaultRandom(),
  batchId: uuid("batch_id").notNull().references(() => batches.id, { onDelete: "cascade" }),
  subjectName: varchar("subject_name", { length: 100 }).notNull(),
  title: varchar("title", { length: 255 }).notNull(), // e.g. "Midterm Math Exam"
  date: timestamp("date", { withTimezone: true }).notNull(),
  maxMarks: integer("max_marks").notNull(),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  // Critical: dashboard fetches tests by batchId constantly
  index("idx_tests_batch_id").on(table.batchId),
  index("idx_tests_batch_date").on(table.batchId, table.date.desc()),
]);

export const testMarks = pgTable("test_marks", {
  id: uuid("id").primaryKey().defaultRandom(),
  testId: uuid("test_id").notNull().references(() => tests.id, { onDelete: "cascade" }),
  studentId: uuid("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  marksObtained: integer("marks_obtained"), // can be null if absent or not graded yet
  remarks: text("remarks"),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("uq_test_student").on(table.testId, table.studentId), // one mark entry per student per test
  // Critical: leaderboard/dashboard fetches all marks for a test
  index("idx_test_marks_test_id").on(table.testId),
  // Critical: student dashboard fetches all marks for a student
  index("idx_test_marks_student_id").on(table.studentId),
  // Performance: composite for batch analytics
  index("idx_test_marks_student_test").on(table.studentId, table.testId),
]);
