import { pgTable, uuid, varchar, timestamp, boolean, integer } from "drizzle-orm/pg-core"

export const otpVerifications = pgTable("otp_verifications", {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 255 }).notNull(),
    otpHash: varchar("otp_hash", { length: 255 }).notNull(), // hashed otp
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    isUsed: boolean("is_used").notNull().default(false),
    attempts: integer("attempts").notNull().default(0),  // brute-force protection
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})