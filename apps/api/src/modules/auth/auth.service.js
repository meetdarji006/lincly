import { ROLES } from "@lincly/shared";
import { ConflictError, UnauthorizedError, ValidationError } from "../../lib/errors.js";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../../lib/jwt.js";
import { checkOtp, ensureOtp, saveOtp, savePasswordResetOtp, verifyOtp } from "../../lib/otp.js";
import { hashPassword, verifyPassword } from "../../lib/password.js";
import {
  cleanExpiredTokens,
  isRefreshTokenValid,
  revokeAllUserTokens,
  revokeRefreshToken,
  storeRefreshToken,
} from "../../lib/refresh-token.js";
import { meCache } from "./auth.cache.js";
import {
  createUser,
  findTeacherIdByUserId,
  findUserByEmail,
  findUserById,
  markUserVerified,
  updateUserPassword,
} from "./auth.repository.js";
import { tokenPayload, withoutPasswordHash } from "./auth.serializer.js";
import { env } from "../../config/env.js";
import { logger } from "../../middleware/logger.js";

function issueTokens(user) {
  const payload = tokenPayload(user);
  return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
}

export async function registerOwner({ email, password, name }) {
  const existingUser = await findUserByEmail(email);
  if (existingUser) return { existing: true };

  const user = await createUser({
    email,
    passwordHash: await hashPassword(password),
    name,
    role: ROLES.OWNER,
  });

  // Send the email-verification OTP.
  // Tokens are NOT issued here — the user must verify their email before they
  // can log in. Issuing tokens pre-verification would allow an unverified account
  // to access protected API endpoints.
  await saveOtp(email);

  return { user: withoutPasswordHash(user) };
}

/**
 * Resend the email verification OTP for an unverified owner account.
 * Silently does nothing if the email is unknown or already verified
 * (so callers can always return a generic success to avoid email enumeration).
 * The 60-second cooldown is enforced inside saveOtp().
 */
export async function resendVerificationOtp(email) {
  const user = await findUserByEmail(email);
  if (!user || user.isVerified) return; // silent — no enumeration
  await saveOtp(email);
}


export async function verifyEmail({ email, otp }) {
  await verifyOtp(email, otp);
  const user = await markUserVerified(email);
  if (!user) throw new ConflictError("User not found for this email");

  // Issue tokens immediately — email ownership is proven, no second OTP needed.
  const tokens = issueTokens(user);
  await Promise.all([
    storeRefreshToken(user.id, tokens.refreshToken),
    cleanExpiredTokens(user.id),
  ]);

  return { user: withoutPasswordHash(user), ...tokens };
}

export async function login({ email, password }) {
  const user = await findUserByEmail(email);
  if (!user) throw new UnauthorizedError("Invalid email or password");

  const isMatch = await verifyPassword(password, user.passwordHash);
  if (!isMatch) throw new UnauthorizedError("Invalid email or password");
  if (!user.isActive) throw new UnauthorizedError("Account is inactive");

  if (!user.isVerified) {
    await ensureOtp(email);
    return { emailNotVerified: true, email };
  }

  // Credentials are valid — send an OTP for the second factor.
  // Tokens are NOT issued yet; the client must verify the OTP first.
  await saveOtp(email);
  return { otpRequired: true, email, role: user.role };
}

/**
 * Second step of login: verify the OTP sent to email after password check,
 * then issue access + refresh tokens and return the authenticated user.
 */
export async function verifyLoginOtp({ email, otp }) {
  await verifyOtp(email, otp);

  const user = await findUserByEmail(email);
  if (!user || !user.isActive) throw new UnauthorizedError("User not found or inactive");

  const tokens = issueTokens(user);

  // Store the new refresh token and clean up stale tokens in parallel.
  await Promise.all([
    storeRefreshToken(user.id, tokens.refreshToken),
    cleanExpiredTokens(user.id),
  ]);

  const safeUser = withoutPasswordHash(user);
  const teacherId = user.role === ROLES.TEACHER ? await findTeacherIdByUserId(user.id) : null;
  return { user: { ...safeUser, teacherId }, ...tokens };
}

export async function refresh(refreshToken) {
  if (!refreshToken) throw new UnauthorizedError("Refresh token required");

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      throw new UnauthorizedError("Refresh token expired. Please log in again.");
    }
    throw new UnauthorizedError("Invalid refresh token");
  }

  // Validate token in DB and fetch current user in parallel.
  const [valid, user] = await Promise.all([
    isRefreshTokenValid(refreshToken),
    findUserById(payload.id),
  ]);

  if (!valid) throw new UnauthorizedError("Refresh token has been revoked");
  if (!user || !user.isActive) throw new UnauthorizedError("Invalid user");

  // FIXED: Token rotation is sequential to prevent a partial-failure race.
  // If storeRefreshToken fails, the old token is still valid — user is not locked out.
  // If revokeRefreshToken fails after store, we have two valid tokens briefly — acceptable.
  const tokens = issueTokens(user);
  await storeRefreshToken(user.id, tokens.refreshToken);
  await revokeRefreshToken(refreshToken);

  return tokens;
}

export async function logout(refreshToken) {
  if (refreshToken) await revokeRefreshToken(refreshToken);
}

export async function getMe(userId) {
  return meCache.getOrBuild(userId, async () => {
    const user = await findUserById(userId);
    if (!user || !user.isActive) throw new UnauthorizedError("User not found or inactive");
    const safeUser = withoutPasswordHash(user);
    if (safeUser.role === ROLES.TEACHER) {
      safeUser.teacherId = await findTeacherIdByUserId(user.id);
    }
    return safeUser;
  });
}

/**
 * Invalidates the meCache for a user — call after profile updates (name, email).
 * This ensures /me returns fresh data immediately after an update.
 */
export function invalidateMeCache(userId) {
  meCache.invalidate(userId);
}

/**
 * Step 1 of password reset: send an OTP to the email.
 * Silently succeeds even if the email doesn't exist — prevents email enumeration.
 */
export async function requestPasswordReset(email) {
  const user = await findUserByEmail(email);
  if (!user) {
    if (env.NODE_ENV !== "production") {
      logger.info(`[Dev] Password reset requested for unregistered email: ${email}. Silently ignoring.`);
    }
    return; // silent — do not reveal whether the email is registered
  }
  await savePasswordResetOtp(email);
}

/**
 * Step 1.5 of password reset: verify OTP WITHOUT marking it as used.
 * Used for intermediate validation screen.
 */
export async function checkPasswordResetOtp({ email, otp }) {
  await checkOtp(email, otp);
}

export async function resetPassword({ email, otp, newPassword }) {
  await verifyOtp(email, otp);

  const user = await findUserByEmail(email);
  if (!user) throw new UnauthorizedError("User not found");

  const passwordHash = await hashPassword(newPassword);
  await updateUserPassword(email, passwordHash);

  // Invalidate all active sessions — user must log in fresh with the new password.
  await revokeAllUserTokens(user.id);
  meCache.invalidate(user.id);
}

/**
 * Changes password for an already authenticated user.
 */
export async function changePassword({ userId, currentPassword, newPassword }) {
  const user = await findUserById(userId);
  if (!user) throw new UnauthorizedError("User not found");

  const isMatch = await verifyPassword(currentPassword, user.passwordHash);
  if (!isMatch) throw new UnauthorizedError("Incorrect current password");

  const passwordHash = await hashPassword(newPassword);
  await updateUserPassword(user.email, passwordHash);

  // Note: we do not log out the user per the user's requirement.
  // Their current JWTs remain valid since tokenVersion isn't currently strictly checked on JWT verify.
}
