import { eq, and } from "drizzle-orm";
import { db } from "../../db/index.js";
import { plans, subscriptions, users, institutes } from "../../db/schema/index.js";

// ─── Plans ───────────────────────────────────────────────────────────────────

export async function listAllPlans() {
  return db
    .select()
    .from(plans)
    .where(eq(plans.isActive, true))
    .orderBy(plans.sortOrder);
}

export async function findPlanById(planId) {
  const [plan] = await db.select().from(plans).where(eq(plans.id, planId));
  return plan || null;
}

export async function findPlanByName(name) {
  const [plan] = await db.select().from(plans).where(eq(plans.name, name));
  return plan || null;
}

// ─── Subscriptions ───────────────────────────────────────────────────────────

export async function findSubscriptionByOwnerId(ownerId) {
  const [row] = await db
    .select({
      id:                 subscriptions.id,
      ownerId:            subscriptions.ownerId,
      instituteId:        subscriptions.instituteId,
      status:             subscriptions.status,
      billingInterval:    subscriptions.billingInterval,
      razorpayOrderId:    subscriptions.razorpayOrderId,
      razorpayPaymentId:  subscriptions.razorpayPaymentId,
      currentPeriodStart: subscriptions.currentPeriodStart,
      currentPeriodEnd:   subscriptions.currentPeriodEnd,
      updatedAt:          subscriptions.updatedAt,
      plan: {
        id:           plans.id,
        name:         plans.name,
        displayName:  plans.displayName,
        priceInPaise: plans.priceInPaise,
        maxStudents:  plans.maxStudents,
        maxTeachers:  plans.maxTeachers,
        maxBatches:   plans.maxBatches,
        features:     plans.features,
        sortOrder:    plans.sortOrder,
      },
      institute: {
        id:         institutes.id,
        name:       institutes.name,
        logoUrl:    institutes.logoUrl,
        brandColor: institutes.brandColor,
        tagline:    institutes.tagline,
      },
    })
    .from(subscriptions)
    .innerJoin(plans, eq(subscriptions.planId, plans.id))
    .leftJoin(institutes, eq(subscriptions.instituteId, institutes.id))
    .where(eq(subscriptions.ownerId, ownerId));
  return row || null;
}

export async function findSubscriptionByOrderId(orderId) {
  const [row] = await db
    .select({
      id:                 subscriptions.id,
      ownerId:            subscriptions.ownerId,
      instituteId:        subscriptions.instituteId,
      status:             subscriptions.status,
      billingInterval:    subscriptions.billingInterval,
      razorpayOrderId:    subscriptions.razorpayOrderId,
      razorpayPaymentId:  subscriptions.razorpayPaymentId,
      currentPeriodStart: subscriptions.currentPeriodStart,
      currentPeriodEnd:   subscriptions.currentPeriodEnd,
      updatedAt:          subscriptions.updatedAt,
      plan: {
        id:           plans.id,
        name:         plans.name,
        displayName:  plans.displayName,
        priceInPaise: plans.priceInPaise,
        maxStudents:  plans.maxStudents,
        maxTeachers:  plans.maxTeachers,
        maxBatches:   plans.maxBatches,
        features:     plans.features,
        sortOrder:    plans.sortOrder,
      },
      institute: {
        id:         institutes.id,
        name:       institutes.name,
        logoUrl:    institutes.logoUrl,
        brandColor: institutes.brandColor,
        tagline:    institutes.tagline,
      },
    })
    .from(subscriptions)
    .innerJoin(plans, eq(subscriptions.planId, plans.id))
    .leftJoin(institutes, eq(subscriptions.instituteId, institutes.id))
    .where(eq(subscriptions.razorpayOrderId, orderId));
  return row || null;
}

/** Create a pending subscription when an order is created. */
export async function upsertPendingSubscription({ ownerId, instituteId, planId, razorpayOrderId }) {
  // First, check if there is an active subscription
  const existing = await findSubscriptionByOwnerId(ownerId);

  if (existing && existing.status === "active") {
    // If they already have an active subscription, we PRESERVE their status, planId, and currentPeriodEnd!
    // We only update the razorpayOrderId so we can verify it later.
    const [row] = await db
      .update(subscriptions)
      .set({
        razorpayOrderId,
        razorpayPaymentId: null,
        razorpaySignature: null,
        updatedAt:         new Date(),
      })
      .where(eq(subscriptions.ownerId, ownerId))
      .returning();
    return row;
  }

  // Otherwise, if they don't have one or it is expired/pending, we do the full upsert to "pending"
  const [row] = await db
    .insert(subscriptions)
    .values({
      ownerId,
      instituteId,
      planId,
      status:          "pending",
      razorpayOrderId,
      currentPeriodStart: new Date(),
      currentPeriodEnd:   null,
      updatedAt:          new Date(),
    })
    .onConflictDoUpdate({
      target: subscriptions.ownerId,
      set: {
        planId,
        instituteId,
        status:          "pending",
        razorpayOrderId,
        razorpayPaymentId:  null,
        razorpaySignature:  null,
        currentPeriodEnd:   null,
        updatedAt:          new Date(),
      },
    })
    .returning();
  return row;
}

/** Activate a subscription after successful payment verification. */
export async function activateSubscription({ ownerId, planId, billingInterval, razorpayPaymentId, razorpaySignature, currentPeriodEnd }) {
  const [row] = await db
    .update(subscriptions)
    .set({
      planId,
      billingInterval,
      status:            "active",
      razorpayPaymentId,
      razorpaySignature,
      currentPeriodEnd,
      updatedAt:         new Date(),
    })
    .where(eq(subscriptions.ownerId, ownerId))
    .returning();
  return row;
}

/** Mark a subscription as expired (called by webhook or cron). */
export async function expireSubscription(ownerId) {
  await db
    .update(subscriptions)
    .set({ status: "expired", updatedAt: new Date() })
    .where(eq(subscriptions.ownerId, ownerId));
}

/** Provision a free plan subscription — idempotent. */
export async function ensureFreePlan(ownerId, instituteId, freePlanId) {
  await db
    .insert(subscriptions)
    .values({
      ownerId,
      instituteId,
      planId:             freePlanId,
      status:             "active",
      currentPeriodStart: new Date(),
      currentPeriodEnd:   null,
      updatedAt:          new Date(),
    })
    .onConflictDoNothing({ target: subscriptions.ownerId });
}

/** Find owner user of an institute. */
export async function findOwnerByInstituteId(instituteId) {
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.instituteId, instituteId), eq(users.role, "owner")));
  return row || null;
}

/** Mark a pending subscription as past_due after a payment.failed webhook. */
export async function markSubscriptionPastDue(razorpayOrderId) {
  await db
    .update(subscriptions)
    .set({ status: "past_due", updatedAt: new Date() })
    .where(
      and(
        eq(subscriptions.razorpayOrderId, razorpayOrderId),
        eq(subscriptions.status, "pending"), // only downgrade pending — never active
      )
    );
}

/**
 * Activate a public (guest-checkout) user after successful payment verification.
 * Sets isActive=true and isVerified=true on the previously-pending user row.
 * CRITICAL-03: this is the moment a ghost becomes a real account.
 */
export async function activatePublicUser(ownerId) {
  await db
    .update(users)
    .set({ isActive: true, isVerified: true, updatedAt: new Date() })
    .where(eq(users.id, ownerId));
}

/** Atomic subscription activation + guest user activation (P1-06). */
export async function activateSubscriptionAndPublicUser({
  ownerId,
  planId,
  billingInterval,
  razorpayPaymentId,
  razorpaySignature,
  currentPeriodEnd,
}) {
  return db.transaction(async (tx) => {
    await tx
      .update(subscriptions)
      .set({
        planId,
        billingInterval,
        status: "active",
        razorpayPaymentId,
        razorpaySignature,
        currentPeriodEnd,
        updatedAt: new Date(),
      })
      .where(eq(subscriptions.ownerId, ownerId));

    await tx
      .update(users)
      .set({ isActive: true, isVerified: true, updatedAt: new Date() })
      .where(eq(users.id, ownerId));
  });
}

/**
 * Update fields on a pending (inactive) public user — used when a guest retries
 * checkout with the same email (abandoned cart scenario).
 */
export async function updatePublicPendingUser(userId, patch) {
  await db
    .update(users)
    .set({ ...patch, updatedAt: new Date() })
    .where(and(eq(users.id, userId), eq(users.isActive, false)));
}

/**
 * Delete ghost/abandoned checkout accounts:
 *   - role = 'owner'
 *   - isActive = false  (never activated by a successful payment)
 *   - created more than 2 hours ago
 *   - no active subscription (protects against edge-case timing)
 *
 * Called by the hourly cron job.
 */
export async function cleanGhostUsers() {
  const cutoff = new Date(Date.now() - 2 * 60 * 60 * 1000); // 2 hours ago
  const { sql } = await import("drizzle-orm");
  const result = await db.execute(sql`
    DELETE FROM users u
    WHERE u.role       = 'owner'
      AND u.is_active  = false
      AND u.created_at < ${cutoff}
      AND NOT EXISTS (
        SELECT 1 FROM subscriptions s
        WHERE s.owner_id = u.id
          AND s.status   = 'active'
      )
  `);
  return result.rowCount ?? 0;
}
