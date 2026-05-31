import { pgTable, uuid, varchar, text, boolean, timestamp, index, uniqueIndex } from "drizzle-orm/pg-core";
import { users } from "./users.js";
import { institutes } from "./institutes.js";

// ─── Teachers ───
export const teachers = pgTable("teachers", {
  id: uuid("id").primaryKey().defaultRandom(),
  instituteId: uuid("institute_id").notNull().references(() => institutes.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  phone: varchar("phone", { length: 20 }).notNull(),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  // Critical: getTeacherDashboard resolves teacher by userId every request
  index("idx_teachers_user_id").on(table.userId),
  index("idx_teachers_institute_id").on(table.instituteId),
  uniqueIndex("uq_teachers_user_institute").on(table.userId, table.instituteId),
]);
