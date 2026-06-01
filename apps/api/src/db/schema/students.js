import { pgTable, uuid, varchar, text, boolean, timestamp, date, index, uniqueIndex } from "drizzle-orm/pg-core";
import { users } from "./users.js";
import { institutes } from "./institutes.js";

// ─── Students ───
export const students = pgTable("students", {
  id: uuid("id").primaryKey().defaultRandom(),
  instituteId: uuid("institute_id").notNull().references(() => institutes.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  phone: varchar("phone", { length: 20 }).notNull(),
  // Fix #9: parent fields are optional for self-join students who register via invite link
  parentName: varchar("parent_name", { length: 100 }),
  parentPhone: varchar("parent_phone", { length: 20 }),
  // standard is also optional — self-join students may not have it set yet
  standard: varchar("standard", { length: 20 }),
  address: text("address"),
  dateOfBirth: date("date_of_birth"),
  isActive: boolean("is_active").notNull().default(true),
  approvalStatus: varchar("approval_status", { length: 20 }).notNull().default("approved"),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  // Critical: getStudentDashboard resolves student by userId every request
  index("idx_students_user_id").on(table.userId),
  index("idx_students_institute_active").on(table.instituteId, table.isActive),
  index("idx_students_institute_approval").on(table.instituteId, table.approvalStatus),
  uniqueIndex("uq_students_user_institute").on(table.userId, table.instituteId),
]);
