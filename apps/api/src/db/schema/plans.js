import { pgTable, uuid, varchar, integer, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";

/**
 * Static plan catalogue — seeded once, never mutated at runtime.
 * Pricing is stored in **paise** (100 paise = ₹1).
 * Limit values of -1 mean "unlimited".
 */
export const plans = pgTable("plans", {
  id:           uuid("id").primaryKey().defaultRandom(),
  name:         varchar("name",         { length: 20  }).notNull().unique(), // free|base|starter|pro|max
  displayName:  varchar("display_name", { length: 50  }).notNull(),
  priceInPaise: integer("price_in_paise").notNull().default(0),              // 0 for free
  maxStudents:  integer("max_students").notNull(),                           // -1 = unlimited
  maxTeachers:  integer("max_teachers").notNull(),
  maxBatches:   integer("max_batches").notNull(),
  features:     jsonb("features").notNull().default([]),                     // string[]
  isActive:     boolean("is_active").notNull().default(true),
  sortOrder:    integer("sort_order").notNull().default(0),                  // display ordering
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
