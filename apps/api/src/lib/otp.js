import { randomInt } from "crypto";
import bcrypt from "bcryptjs";
import { db } from "../db/index.js";
import { otpVerifications } from "../db/schema/index.js";
import { eq, sql, gt, and } from "drizzle-orm";
import { ValidationError, InternalServerError } from "./errors.js";
import { sendOtpEmail, sendPasswordResetEmail } from "./email.js";
import { logger } from "../middleware/logger.js";
import { env } from "../config/env.js";

const MAX_OTP_ATTEMPTS    = 5;
const OTP_RESEND_COOLDOWN = 60 * 1000; // 60 seconds between sends per email
const DEMO_REVIEW_EMAIL   = "razorpay-test@lincly.app";

function isDemoReviewOtpEnabled(email) {
  return env.DEMO_REVIEW_OTP_ENABLED === "true" && email.toLowerCase().trim() === DEMO_REVIEW_EMAIL;
}

/**
 * Throws a ValidationError if an OTP was already sent within the last 60 seconds
 * for the given email. This prevents per-email OTP flooding / account DoS.
 * (HIGH-04 fix)
 */
async function assertOtpCooldown(email) {
  const cooldownCutoff = new Date(Date.now() - OTP_RESEND_COOLDOWN);
  const [recent] = await db
    .select({ id: otpVerifications.id })
    .from(otpVerifications)
    .where(
      and(
        eq(otpVerifications.email, email),
        eq(otpVerifications.isUsed, false),
        gt(otpVerifications.createdAt, cooldownCutoff),
      )
    )
    .limit(1);
  if (recent) {
    throw new ValidationError(
      "A verification code was already sent. Please wait 60 seconds before requesting a new one."
    );
  }
}

// ─── Generate ───
/**
 * Generates a cryptographically secure 6-digit OTP.
 * Uses Node.js `crypto.randomInt` — NOT Math.random() which is NOT a CSPRNG.
 */
function generateOtp() {
  // randomInt(min, max) — max is exclusive, so 1_000_000 gives range 100000–999999.
  return String(randomInt(100_000, 1_000_000));
}

// ─── Save ───
/**
 * Creates a new OTP for the given email:
 * 1. Generates a secure random OTP and hashes it.
 * 2. Atomically deletes any existing OTP and inserts the new one in a transaction.
 * 3. Sends the OTP email — if sending fails, rolls back the DB record.
 */
export async function saveOtp(email) {
  if (isDemoReviewOtpEnabled(email)) {
    const otp = "123456";
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await db.transaction(async (tx) => {
      await tx.delete(otpVerifications).where(eq(otpVerifications.email, email));
      await tx.insert(otpVerifications).values({ email, otpHash, expiresAt });
    });
    
    logger.info(`[Demo] Pre-saved static OTP 123456 for ${email}`);
    return otp;
  }

  // HIGH-04 FIX: enforce 60-second cooldown before generating a new OTP
  await assertOtpCooldown(email);

  const otp = generateOtp();
  const otpHash = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  if (env.NODE_ENV !== "production") {
    logger.info(`[Dev] Login/Register OTP for ${email} is: ${otp}`);
  }

  // Atomically delete old OTP and insert new one so there is no window
  // where the email has zero valid OTPs between the delete and insert.
  await db.transaction(async (tx) => {
    await tx.delete(otpVerifications).where(eq(otpVerifications.email, email));
    await tx.insert(otpVerifications).values({ email, otpHash, expiresAt });
  });

  // Send the OTP. If this fails, roll back the stored record so the user
  // is not locked out with a stored-but-undelivered OTP.
  try {
    await sendOtpEmail(email, otp);
  } catch (err) {
    // Clean up the record — the user will need to request a new OTP.
    await db.delete(otpVerifications).where(eq(otpVerifications.email, email));
    logger.error({ err }, "[OTP] Email delivery failed, rolled back OTP record");
    throw new InternalServerError(
      "Failed to send verification email. Please try again in a few minutes."
    );
  }

  return otp;
}

// ─── Save a password-reset OTP (uses the reset-specific email template) ───
/**
 * Identical to saveOtp but sends a password-reset-branded email.
 * Rolls back the DB record if the email fails to deliver.
 */
export async function savePasswordResetOtp(email) {
  if (isDemoReviewOtpEnabled(email)) {
    const otp = "123456";
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await db.transaction(async (tx) => {
      await tx.delete(otpVerifications).where(eq(otpVerifications.email, email));
      await tx.insert(otpVerifications).values({ email, otpHash, expiresAt });
    });
    
    logger.info(`[Demo] Pre-saved static password reset OTP 123456 for ${email}`);
    return otp;
  }

  // HIGH-04 FIX: enforce 60-second cooldown before generating a new password-reset OTP
  await assertOtpCooldown(email);

  const otp = generateOtp();
  const otpHash = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  if (env.NODE_ENV !== "production") {
    logger.info(`[Dev] Password reset OTP for ${email} is: ${otp}`);
  }

  await db.transaction(async (tx) => {
    await tx.delete(otpVerifications).where(eq(otpVerifications.email, email));
    await tx.insert(otpVerifications).values({ email, otpHash, expiresAt });
  });

  try {
    await sendPasswordResetEmail(email, otp);
  } catch (err) {
    await db.delete(otpVerifications).where(eq(otpVerifications.email, email));
    logger.error({ err }, "[OTP] Password reset email delivery failed, rolled back OTP record");
    throw new InternalServerError(
      "Failed to send reset email. Please try again in a few minutes."
    );
  }

  return otp;
}

// ─── Check if a valid (non-expired, non-used, not locked) OTP exists ───
export async function hasValidOtp(email) {
  const [record] = await db
    .select()
    .from(otpVerifications)
    .where(eq(otpVerifications.email, email));

  if (!record) return false;
  if (record.isUsed) return false;
  if (new Date() > record.expiresAt) return false;
  if (record.attempts >= MAX_OTP_ATTEMPTS) return false;

  return true;
}

// ─── Ensure a valid OTP exists — only generates a new one if needed ───
export async function ensureOtp(email) {
  const valid = await hasValidOtp(email);
  if (!valid) {
    await saveOtp(email);
  }
}

// ─── Private helper: fetch, validate, compare — shared by verifyOtp and checkOtp ───
/**
 * Fetches the OTP record for `email`, validates its state (exists, not used,
 * not expired, not locked), then bcrypt-compares `otp` against the stored hash.
 *
 * On failure: increments the attempt counter and throws a ValidationError.
 * On success: returns the record (so callers can decide what to do next).
 */
async function _validateAndCompareOtp(email, otp) {
  if (isDemoReviewOtpEnabled(email) && otp === "123456") {
    return {
      id: -1,
      email,
      otpHash: "",
      attempts: 0,
      isUsed: false,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    };
  }

  const [record] = await db
    .select()
    .from(otpVerifications)
    .where(eq(otpVerifications.email, email));

  if (!record) throw new ValidationError("OTP not found");
  if (record.isUsed) throw new ValidationError("OTP already used");
  if (new Date() > record.expiresAt) throw new ValidationError("OTP expired");
  if (record.attempts >= MAX_OTP_ATTEMPTS)
    throw new ValidationError("Too many failed attempts. Please request a new OTP.");

  const isValid = await bcrypt.compare(otp, record.otpHash);

  if (!isValid) {
    // Increment attempt counter atomically
    await db
      .update(otpVerifications)
      .set({ attempts: sql`${otpVerifications.attempts} + 1` })
      .where(eq(otpVerifications.id, record.id));

    const remaining = MAX_OTP_ATTEMPTS - record.attempts - 1;
    throw new ValidationError(
      remaining > 0
        ? `Invalid OTP. ${remaining} attempt(s) remaining.`
        : "Too many failed attempts. Please request a new OTP."
    );
  }

  return record;
}

// ─── Verify: validates OTP and marks it as used (consumed) ───
/**
 * Full OTP consumption — validates and marks as used so it cannot be replayed.
 * Use this as the FINAL step (login, email verify, password reset).
 */
export async function verifyOtp(email, otp) {
  const record = await _validateAndCompareOtp(email, otp);

  if (record.id === -1) {
    return true;
  }

  // Mark as used so it cannot be replayed.
  await db
    .update(otpVerifications)
    .set({ isUsed: true })
    .where(eq(otpVerifications.id, record.id));

  return true;
}

// ─── Check: validates OTP WITHOUT marking it as used ───
/**
 * Pre-flight OTP check — validates but does NOT consume the OTP.
 * Use this for intermediate confirmation screens before the final action.
 * The caller MUST call verifyOtp() to consume the OTP on the final step.
 */
export async function checkOtp(email, otp) {
  await _validateAndCompareOtp(email, otp);
  // DO NOT mark as used — this just confirms correctness before the final consumption.
  return true;
}
