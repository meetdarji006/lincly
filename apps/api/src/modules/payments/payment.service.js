import Razorpay from "razorpay";
import crypto from "crypto";
import { env } from "../../config/env.js";
import { logger } from "../../middleware/logger.js";
import { ValidationError, NotFoundError, ForbiddenError } from "../../lib/errors.js";
import { sendSupportContactEmail } from "../../lib/email.js";
import { invalidateSubscriptionCache } from "../../lib/subscription-cache.js";

import {
  listAllPlans,
  findPlanById,
  findPlanByName,
  findSubscriptionByOwnerId,
  findSubscriptionByOrderId,
  upsertPendingSubscription,
  activateSubscription,
  expireSubscription,
  ensureFreePlan,
  findOwnerByInstituteId,
  markSubscriptionPastDue,
  activateSubscriptionAndPublicUser,
  updatePublicPendingUser,
} from "./payment.repository.js";

import {
  createUser,
  findUserByEmail,
  findUserById,
} from "../auth/auth.repository.js";
import { hashPassword } from "../../lib/password.js";

// ─── Cryptographic Constant-Time Comparison ──────────────────────────────────
/**
 * Cryptographically constant-time string comparison to prevent timing attacks.
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
function safeCompare(a, b) {
  const aBuf = Buffer.from(a || "", "utf8");
  const bBuf = Buffer.from(b || "", "utf8");
  if (aBuf.length !== bBuf.length) {
    crypto.timingSafeEqual(aBuf, aBuf);
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

// ─── Plan hierarchy (lower index = lower tier) ────────────────────────────────
const PLAN_HIERARCHY = ["free", "base", "starter", "pro", "max"];

export function isPlanAtLeast(currentPlan, requiredPlan) {
  const currentIdx = PLAN_HIERARCHY.indexOf(currentPlan);
  const requiredIdx = PLAN_HIERARCHY.indexOf(requiredPlan);
  return currentIdx >= requiredIdx;
}

// ─── Razorpay client (lazy — only instantiated when keys are present) ─────────
let _rzpClient = null;
function getRazorpay() {
  if (!_rzpClient) {
    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
      throw new ValidationError("Razorpay keys are not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to your .env file.");
    }
    _rzpClient = new Razorpay({
      key_id:     env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });
  }
  return _rzpClient;
}

function calculatePlanAmount(plan, billingInterval = "monthly") {
  return billingInterval === "yearly"
    ? Math.round(plan.priceInPaise * 12 * 0.8)
    : plan.priceInPaise;
}

async function assertVerifiedRazorpayPayment({ rzp, orderId, paymentId, expectedAmount }) {
  const [order, payment] = await Promise.all([
    rzp.orders.fetch(orderId),
    rzp.payments.fetch(paymentId),
  ]);

  if (payment.order_id !== orderId) {
    throw new ValidationError("Payment verification failed: payment does not belong to this order.");
  }
  if (payment.currency !== "INR" || Number(payment.amount) !== Number(expectedAmount)) {
    throw new ValidationError("Payment verification failed: amount or currency mismatch.");
  }
  if (!["captured", "authorized"].includes(payment.status)) {
    throw new ValidationError("Payment is not completed yet.");
  }

  return { order, payment };
}

// ─── Public service functions ─────────────────────────────────────────────────

/** Return all active plans sorted by tier. */
export async function getPlans() {
  return listAllPlans();
}

export async function createOrder({ ownerId, instituteId, planId, billingInterval = "monthly" }) {
  const plan = await findPlanById(planId);
  if (!plan) throw new NotFoundError("Plan", planId);
  if (!plan.isActive) throw new ValidationError("This plan is no longer available.");
  if (plan.name === "free") throw new ValidationError("The Free plan cannot be purchased.");

  // Apply a 20% discount if billing yearly
  const amount = calculatePlanAmount(plan, billingInterval);

  const rzp = getRazorpay();

  const order = await rzp.orders.create({
    amount,
    currency: "INR",
    receipt:  `sub_${ownerId.slice(0, 8)}_${Date.now()}`,
    notes: {
      ownerId,
      instituteId: instituteId || "",
      planId,
      planName: plan.name,
      billingInterval,
    },
  });

  // Persist pending subscription (protects active plans by not disrupting status/planId/currentPeriodEnd)
  await upsertPendingSubscription({
    ownerId,
    instituteId,
    planId,
    razorpayOrderId: order.id,
  });

  return {
    orderId:      order.id,
    amount:       order.amount,
    currency:     order.currency,
    keyId:        env.RAZORPAY_KEY_ID,
    planName:     plan.displayName,
    planId:       plan.id,
    billingInterval,
  };
}

/**
 * Verify Razorpay payment signature and activate the subscription.
 * HMAC-SHA256: razorpay_order_id + "|" + razorpay_payment_id
 */
export async function verifyPayment({ ownerId, orderId, paymentId, signature }) {
  const expectedSignature = crypto
    .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  if (!safeCompare(expectedSignature, signature)) {
    throw new ValidationError("Payment verification failed: invalid signature.");
  }

  // Fetch the order from Razorpay to get the plan details and interval securely from notes
  const rzp = getRazorpay();
  const pendingSub = await findSubscriptionByOwnerId(ownerId);
  if (!pendingSub || pendingSub.razorpayOrderId !== orderId) {
    throw new ValidationError("Order not found or does not belong to this account.");
  }

  const order = await rzp.orders.fetch(orderId);
  const planId = order.notes.planId;
  const billingInterval = order.notes.billingInterval || "monthly";

  const plan = await findPlanById(planId);
  if (!plan) throw new NotFoundError("Plan", planId);

  await assertVerifiedRazorpayPayment({
    rzp,
    orderId,
    paymentId,
    expectedAmount: calculatePlanAmount(plan, billingInterval),
  });

  // Look up current subscription to calculate remaining value
  const sub = await findSubscriptionByOwnerId(ownerId);

  const now = new Date();
  let remainingValue = 0;

  // Calculate remaining monetary value of the active paid plan
  if (sub.status === "active" && sub.plan.name !== "free" && sub.currentPeriodEnd && sub.currentPeriodEnd > now) {
    const timeRemainingMs = sub.currentPeriodEnd.getTime() - now.getTime();
    const oldInterval = sub.billingInterval || "monthly";
    const oldDurationDays = oldInterval === "yearly" ? 365 : 30;
    const oldPrice = oldInterval === "yearly"
      ? Math.round(sub.plan.priceInPaise * 12 * 0.8)
      : sub.plan.priceInPaise;

    const oldPricePerMs = oldPrice / (oldDurationDays * 24 * 60 * 60 * 1000);
    remainingValue = timeRemainingMs * oldPricePerMs;
  }

  // Calculate new duration and price per day
  const newDurationDays = billingInterval === "yearly" ? 365 : 30;
  const newPrice = calculatePlanAmount(plan, billingInterval);

  const newPricePerMs = newPrice / (newDurationDays * 24 * 60 * 60 * 1000);

  const currentPeriodEnd = new Date();
  currentPeriodEnd.setDate(currentPeriodEnd.getDate() + newDurationDays);

  if (remainingValue > 0) {
    // Add additional milliseconds of credit on the new plan tier
    const additionalMs = Math.round(remainingValue / newPricePerMs);
    currentPeriodEnd.setTime(currentPeriodEnd.getTime() + additionalMs);
  }

  await activateSubscription({
    ownerId,
    planId,
    billingInterval,
    razorpayPaymentId: paymentId,
    razorpaySignature: signature,
    currentPeriodEnd,
  });
  await invalidateSubscriptionCache(ownerId);

  return { message: "Subscription activated.", expiresAt: currentPeriodEnd };
}

/**
 * Get current subscription for an owner.
 * Auto-marks as expired if the billing period has ended.
 */
export async function getCurrentSubscription(ownerId) {
  let sub = await findSubscriptionByOwnerId(ownerId);

  // If no subscription exists at all, provision free plan
  if (!sub) {
    const freePlan = await findPlanByName("free");
    if (freePlan) {
      await ensureFreePlan(ownerId, null, freePlan.id);
      sub = await findSubscriptionByOwnerId(ownerId);
    }
  }

  // Auto-expire if the billing period ended
  if (sub && sub.status === "active" && sub.currentPeriodEnd && new Date() > sub.currentPeriodEnd) {
    await expireSubscription(ownerId);
    await invalidateSubscriptionCache(ownerId);
    sub = await findSubscriptionByOwnerId(ownerId);
  }

  return sub;
}

/**
 * Handle incoming Razorpay webhooks.
 * Validates the webhook signature before processing.
 */
export async function handleWebhook(rawBody, razorpaySignature) {
  const expectedSignature = crypto
    .createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");

  if (!safeCompare(expectedSignature, razorpaySignature)) {
    throw new ValidationError("Invalid webhook signature.");
  }

  const event = JSON.parse(rawBody);

  if (event.event === "payment.failed") {
    const orderId = event.payload?.payment?.entity?.order_id;
    if (orderId) {
      logger.warn({ orderId }, "[Webhook] Payment failed for order — marking past_due");
      try {
        const sub = await findSubscriptionByOrderId(orderId);
        await markSubscriptionPastDue(orderId);
        if (sub?.ownerId) await invalidateSubscriptionCache(sub.ownerId);
      } catch (markErr) {
        logger.error({ markErr, orderId }, "[Webhook] Failed to mark subscription past_due");
      }
    }
  }

  if (event.event === "payment.captured") {
    const paymentEntity = event.payload?.payment?.entity;
    const orderId = paymentEntity?.order_id;
    const paymentId = paymentEntity?.id;
    if (orderId && paymentId) {
      try {
        await activateSubscriptionFromWebhook({ orderId, paymentId });
      } catch (captureErr) {
        logger.error({ captureErr, orderId, paymentId }, "[Webhook] payment.captured handling failed");
      }
    }
  }

  return { received: true };
}

/**
 * Server-side activation when client verify is skipped (tab closed, etc.).
 * Idempotent: no-op if this payment_id is already active on the subscription.
 */
async function activateSubscriptionFromWebhook({ orderId, paymentId }) {
  const sub = await findSubscriptionByOrderId(orderId);
  if (!sub) {
    logger.warn({ orderId }, "[Webhook] No subscription for order");
    return;
  }

  if (sub.razorpayPaymentId === paymentId && sub.status === "active") {
    return;
  }

  const rzp = getRazorpay();
  const order = await rzp.orders.fetch(orderId);
  const planId = order.notes?.planId;
  const billingInterval = order.notes?.billingInterval || "monthly";
  if (!planId) {
    throw new ValidationError("Order missing planId in notes.");
  }

  const plan = await findPlanById(planId);
  if (!plan) throw new NotFoundError("Plan", planId);

  await assertVerifiedRazorpayPayment({
    rzp,
    orderId,
    paymentId,
    expectedAmount: calculatePlanAmount(plan, billingInterval),
  });

  const newDurationDays = billingInterval === "yearly" ? 365 : 30;
  const currentPeriodEnd = new Date();
  currentPeriodEnd.setDate(currentPeriodEnd.getDate() + newDurationDays);

  const owner = await findUserById(sub.ownerId);
  if (owner && !owner.isActive) {
    await activateSubscriptionAndPublicUser({
      ownerId: sub.ownerId,
      planId,
      billingInterval,
      razorpayPaymentId: paymentId,
      razorpaySignature: null,
      currentPeriodEnd,
    });
  } else {
    await activateSubscription({
      ownerId: sub.ownerId,
      planId,
      billingInterval,
      razorpayPaymentId: paymentId,
      razorpaySignature: null,
      currentPeriodEnd,
    });
  }
  await invalidateSubscriptionCache(sub.ownerId);

  logger.info({ orderId, paymentId, ownerId: sub.ownerId }, "[Webhook] Subscription activated via payment.captured");
}

/**
 * Check whether owner can add more students/teachers/batches given their plan.
 */
export async function checkPlanLimit(ownerId, { students, teachers, batches } = {}) {
  const sub = await getCurrentSubscription(ownerId);
  if (!sub) return;

  const { maxStudents, maxTeachers, maxBatches } = sub.plan;

  if (students !== undefined && maxStudents !== -1 && students >= maxStudents) {
    throw new ForbiddenError(
      `Your ${sub.plan.displayName} plan allows a maximum of ${maxStudents} students. Upgrade to add more.`
    );
  }
  if (teachers !== undefined && maxTeachers !== -1 && teachers >= maxTeachers) {
    throw new ForbiddenError(
      `Your ${sub.plan.displayName} plan allows a maximum of ${maxTeachers} teachers. Upgrade to add more.`
    );
  }
  if (batches !== undefined && maxBatches !== -1 && batches >= maxBatches) {
    throw new ForbiddenError(
      `Your ${sub.plan.displayName} plan allows a maximum of ${maxBatches} batches. Upgrade to add more.`
    );
  }
}

/** Check plan limits given an instituteId. */
export async function checkPlanLimitForInstitute(instituteId, limits = {}) {
  const owner = await findOwnerByInstituteId(instituteId);
  if (!owner) return;
  await checkPlanLimit(owner.id, limits);
}

export { findOwnerByInstituteId } from "./payment.repository.js";

export async function contactSupport({ ownerEmail, ownerName, message, mobile }) {
  await sendSupportContactEmail({
    fromEmail: ownerEmail,
    fromName:  ownerName,
    message,
    mobile,
  });
  return { success: true, message: "Support request sent successfully." };
}

export async function createPublicOrder({ email, planId, billingInterval = "monthly" }) {
  if (!email || typeof email !== "string") {
    throw new ValidationError("A valid email address is required.");
  }

  const normalizedEmail = email.toLowerCase().trim();

  // 1. Check for an existing active account — block them to login instead.
  //    Allow pending/inactive accounts (abandoned checkouts) to retry.
  const existingUser = await findUserByEmail(normalizedEmail);
  if (existingUser) {
    if (existingUser.isActive) {
      throw new ValidationError("An account with this email already exists. Please log in to subscribe.");
    }
    // Inactive user = abandoned checkout — reuse the existing user row.
    // Update the pending user with a fresh placeholder password and continue.
    const placeholderPassword = crypto.randomBytes(32).toString("hex");
    await updatePublicPendingUser(existingUser.id, {
      passwordHash: await hashPassword(placeholderPassword),
    });

    const order = await createOrder({
      ownerId:     existingUser.id,
      instituteId: null,
      planId,
      billingInterval,
    });
    return { ...order, userId: existingUser.id };
  }

  // 2. Create a PENDING (isActive: false) owner user.
  //    This user CANNOT log in until their payment is verified.
  //    isActive=false means getMe / login will reject them.
  //    Ghost cleanup cron deletes these after 2 hours if payment never completes.
  const placeholderName     = "Valued Customer";
  const placeholderPassword = crypto.randomBytes(32).toString("hex");

  const tempUser = await createUser({
    email:        normalizedEmail,
    name:         placeholderName,
    passwordHash: await hashPassword(placeholderPassword),
    role:         "owner",
    isVerified:   false,
    isActive:     false,   // ← CRITICAL-03 fix: not active until payment succeeds
  });

  // 3. Create the Razorpay Order & Pending Subscription
  const order = await createOrder({
    ownerId:     tempUser.id,
    instituteId: null,
    planId,
    billingInterval,
  });
  return { ...order, userId: tempUser.id };
}

export async function verifyPublicPayment({ orderId, paymentId, signature }) {
  // 1. Cryptographically verify signature
  const expectedSignature = crypto
    .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  if (!safeCompare(expectedSignature, signature)) {
    throw new ValidationError("Payment verification failed: invalid signature.");
  }

  // 2. Retrieve the Razorpay order notes to get plan details
  const rzp = getRazorpay();
  const order = await rzp.orders.fetch(orderId);
  const planId = order.notes.planId;
  const billingInterval = order.notes.billingInterval || "monthly";

  const plan = await findPlanById(planId);
  if (!plan) throw new NotFoundError("Plan", planId);

  await assertVerifiedRazorpayPayment({
    rzp,
    orderId,
    paymentId,
    expectedAmount: calculatePlanAmount(plan, billingInterval),
  });

  // 3. Find the pending subscription by orderId
  const sub = await findSubscriptionByOrderId(orderId);
  if (!sub || sub.razorpayOrderId !== orderId) {
    throw new ValidationError("Order not found or does not belong to this transaction.");
  }

  const ownerId = sub.ownerId;
  const newDurationDays = billingInterval === "yearly" ? 365 : 30;

  const currentPeriodEnd = new Date();
  currentPeriodEnd.setDate(currentPeriodEnd.getDate() + newDurationDays);

  await activateSubscriptionAndPublicUser({
    ownerId,
    planId,
    billingInterval,
    razorpayPaymentId: paymentId,
    razorpaySignature: signature,
    currentPeriodEnd,
  });
  await invalidateSubscriptionCache(ownerId);

  // 6. Fetch the user details (passwordHash stripped by caller)
  const user = await findUserById(ownerId);
  const { passwordHash: _pw, ...safeUser } = user;
  return {
    message:   "Subscription activated successfully.",
    user:      safeUser,
    expiresAt: currentPeriodEnd,
  };
}


