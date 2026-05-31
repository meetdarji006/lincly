import { pgTable, uuid, varchar, text, boolean, timestamp, integer, pgEnum, index, uniqueIndex } from "drizzle-orm/pg-core";
import { institutes } from "./institutes.js";

export const roleEnum = pgEnum("role", [
  "super_admin",   // platform owner (you)
  "owner",         // tuition/coaching owner
  "teacher",
  "student"
])

// ─── Users ───
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  instituteId: uuid("institute_id").references(() => institutes.id, { onDelete: "cascade" }),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  role: roleEnum("role").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  isVerified : boolean("is_verified").notNull().default(false),
  /** Bumped on password change to invalidate outstanding JWTs (P2-07). */
  tokenVersion: integer("token_version").notNull().default(0),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  emailIdx: uniqueIndex("idx_users_email").on(t.email),
  instituteIdx: index("idx_users_institute_id").on(t.instituteId),
  roleInstituteIdx: index("idx_users_role_institute").on(t.role, t.instituteId),
}));
