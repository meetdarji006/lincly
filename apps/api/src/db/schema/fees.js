import {
  pgTable, uuid, varchar, integer, text, timestamp, date, index, uniqueIndex
} from "drizzle-orm/pg-core";
import { institutes } from "./institutes.js";
import { batches } from "./batches.js";
import { students } from "./students.js";

// Fee status: 'unpaid' | 'partial' | 'paid'
export const fees = pgTable("fees", {
  id:          uuid("id").primaryKey().defaultRandom(),
  instituteId: uuid("institute_id").notNull().references(() => institutes.id, { onDelete: "cascade" }),
  batchId:     uuid("batch_id").notNull().references(() => batches.id,     { onDelete: "cascade" }),
  studentId:   uuid("student_id").notNull().references(() => students.id,   { onDelete: "cascade" }),

  feePeriod:   varchar("fee_period", { length: 20 }).notNull(), // "YYYY-MM" | "YYYY" | "YYYY-YYYY"
  amount:      integer("amount").notNull(),               // total fee due (in smallest currency unit e.g. paise)
  paidAmount:  integer("paid_amount").notNull().default(0),
  status:      varchar("status", { length: 10 }).notNull().default("unpaid"), // unpaid | partial | paid
  dueDate:     date("due_date"),
  notes:       text("notes"),

  createdAt:   timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:   timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  // One fee record per student per batch per period
  uniqueIndex("uq_fee_student_batch_period").on(table.studentId, table.batchId, table.feePeriod),
  index("idx_fees_batch_period").on(table.batchId, table.feePeriod, table.instituteId),
  // Performance: composite for batch fee analytics
  index("idx_fees_batch_student").on(table.batchId, table.studentId),
]);
