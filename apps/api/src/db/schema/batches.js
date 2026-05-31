import { pgTable, uuid, varchar, integer, jsonb, timestamp, text, uniqueIndex, index } from "drizzle-orm/pg-core";
import { teachers } from "./teachers.js";
import { students } from "./students.js";
import { institutes } from "./institutes.js";

// ─── Batches ───
export const batches = pgTable("batches", {
  id: uuid("id").primaryKey().defaultRandom(),
  instituteId: uuid("institute_id").notNull().references(() => institutes.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(),
  standard: varchar("standard", { length: 20 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("active"),
  schedule: text("schedule"),
  feeType: varchar("fee_type", { length: 20 }).notNull().default("monthly"), // "monthly" | "yearly"
  baseFee: integer("base_fee").default(0), // base expected fee per period
  // startDate: date("start_date").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  // Speed up "get all batches for institute" (most common query)
  index("idx_batches_institute_status").on(table.instituteId, table.status),
]);

// ─── Batch ↔ Students (junction) ───
export const batchStudents = pgTable("batch_students", {
  id: uuid("id").primaryKey().defaultRandom(),
  batchId: uuid("batch_id").notNull().references(() => batches.id, { onDelete: "cascade" }),
  studentId: uuid("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("uq_batch_student").on(table.batchId, table.studentId),
  // Critical: speeds up "get all students in a batch" queries
  index("idx_batch_students_batch_id").on(table.batchId),
  // Critical: speeds up "get all batches for a student" queries
  index("idx_batch_students_student_id").on(table.studentId),
])

// ─── Batch ↔ Teachers ───
export const batchTeachers = pgTable("batch_teachers", {
  id: uuid("id").primaryKey().defaultRandom(),
  batchId: uuid("batch_id").notNull().references(() => batches.id, { onDelete: "cascade" }),
  teacherId: uuid("teacher_id").notNull().references(() => teachers.id, { onDelete: "cascade" }),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("uq_batch_teacher").on(table.batchId, table.teacherId),
  index("idx_batch_teachers_batch_id").on(table.batchId),
  index("idx_batch_teachers_teacher_id").on(table.teacherId),
])

// ─── Batch ↔ Subjects ───
export const batchSubjects = pgTable("batch_subjects", {
  id: uuid("id").primaryKey().defaultRandom(),
  batchId: uuid("batch_id").notNull().references(() => batches.id, { onDelete: "cascade" }),
  subjectName: varchar("subject_name", { length: 100 }).notNull(),
  teacherId: uuid("teacher_id").notNull().references(() => teachers.id, { onDelete: "restrict" }), // who teaches this subject

  assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("uq_batch_subject").on(table.batchId, table.subjectName), // one teacher per subject per batch
  index("idx_batch_subjects_batch_id").on(table.batchId),
  index("idx_batch_subjects_teacher_id").on(table.teacherId),
])
