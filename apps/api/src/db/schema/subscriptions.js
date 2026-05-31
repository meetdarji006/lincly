import { pgTable, uuid, varchar, text, timestamp, index, uniqueIndex, pgEnum } from "drizzle-orm/pg-core";
import { users }      from "./users.js";
import { institutes } from "./institutes.js";
import { plans }      from "./plans.js";

export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "active",
  "expired",
  "cancelled",
  "past_due",
  "pending",   // order created but payment not yet verified
]);

/**
 * One subscription row per owner — upserted on every successful payment.
 * Free plan owners also get a row (status = active, razorpay fields = null,
 * currentPeriodEnd = null meaning "never expires").
 */
export const subscriptions = pgTable("subscriptions", {
  id:                  uuid("id").primaryKey().defaultRandom(),

  // Relations
  ownerId:             uuid("owner_id").notNull()
                         .references(() => users.id,      { onDelete: "cascade" }),
  instituteId:         uuid("institute_id")
                         .references(() => institutes.id, { onDelete: "set null" }),
  planId:              uuid("plan_id").notNull()
                         .references(() => plans.id),

  status:              subscriptionStatusEnum("status").notNull().default("active"),
  billingInterval:     varchar("billing_interval",   { length: 20 }).notNull().default("monthly"),

  // Razorpay identifiers — null for free plan
  razorpayOrderId:     varchar("razorpay_order_id",   { length: 120 }),
  razorpayPaymentId:   varchar("razorpay_payment_id", { length: 120 }),
  razorpaySignature:   text("razorpay_signature"),

  // Billing window
  currentPeriodStart:  timestamp("current_period_start", { withTimezone: true }).notNull().defaultNow(),
  currentPeriodEnd:    timestamp("current_period_end",   { withTimezone: true }),  // null = no expiry (free)

  createdAt:           timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt:           timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  // Only one active subscription per owner at a time
  uniqueIndex("uq_subscription_owner").on(table.ownerId),
  index("idx_subscriptions_institute").on(table.instituteId),
  index("idx_subscriptions_status").on(table.status),
]);
