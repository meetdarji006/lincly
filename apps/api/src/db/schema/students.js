import { pgTable, uuid, varchar, text, boolean, timestamp, date, index, uniqueIndex } from "drizzle-orm/pg-core";
import { users } from "./users.js";
import { institutes } from "./institutes.js";

// ─── Students ───
export const students = pgTable("students", {
  id: uuid("id").primaryKey().defaultRandom(),
  instituteId: uuid("institute_id").notNull().references(() => institutes.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  phone: varchar("phone", { length: 20 }).notNull(),
  parentName: varchar("parent_name", { length: 100 }).notNull(),
  parentPhone: varchar("parent_phone", { length: 20 }).notNull(),
  standard: varchar("standard", { length: 20 }).notNull(),
  address: text("address"),
  dateOfBirth: date("date_of_birth"),
  isActive: boolean("is_active").notNull().default(true),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  // Critical: getStudentDashboard resolves student by userId every request
  index("idx_students_user_id").on(table.userId),
  index("idx_students_institute_active").on(table.instituteId, table.isActive),
  uniqueIndex("uq_students_user_institute").on(table.userId, table.instituteId),
]);
