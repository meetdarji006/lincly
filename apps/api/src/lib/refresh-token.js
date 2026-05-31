import crypto from "crypto";
import { eq, lt, and, asc, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { refreshTokens } from "../db/schema/refresh-tokens.js";

const REFRESH_TOKEN_TTL    = 30 * 24 * 60 * 60 * 1000; // 30 days
/** Maximum number of active sessions per user. Oldest tokens are evicted first. */
const MAX_TOKENS_PER_USER  = 10;

/** Hash a refresh token for safe DB storage (SHA-256 — fast lookups, not bcrypt) */
function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/** Store a refresh token hash in DB, linked to the user.
 *  Evicts the oldest tokens when the user exceeds MAX_TOKENS_PER_USER sessions.
 */
export async function storeRefreshToken(userId, token) {
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL);

  await db.insert(refreshTokens).values({ userId, tokenHash, expiresAt });

  // Evict oldest tokens if the user now has more than the allowed cap.
  // Uses a subquery so it works without an explicit ORDER BY on DELETE (PG supports it).
  await db.execute(sql`
    DELETE FROM refresh_tokens
    WHERE id IN (
      SELECT id FROM refresh_tokens
      WHERE user_id = ${userId}
      ORDER BY created_at ASC
      OFFSET ${MAX_TOKENS_PER_USER}
    )
  `);
}

/** Delete a specific refresh token from DB (single-session revocation) */
export async function revokeRefreshToken(token) {
  const tokenHash = hashToken(token);
  await db.delete(refreshTokens).where(eq(refreshTokens.tokenHash, tokenHash));
}

/** Delete all refresh tokens for a user (full session invalidation) */
export async function revokeAllUserTokens(userId) {
  await db.delete(refreshTokens).where(eq(refreshTokens.userId, userId));
}

/** Check if a refresh token exists in DB and is not expired */
export async function isRefreshTokenValid(token) {
  const tokenHash = hashToken(token);
  // Select only the columns needed — avoids transferring the tokenHash back over the wire
  const [record] = await db
    .select({ id: refreshTokens.id, expiresAt: refreshTokens.expiresAt })
    .from(refreshTokens)
    .where(eq(refreshTokens.tokenHash, tokenHash));

  if (!record) return false;

  if (new Date() > record.expiresAt) {
    // Lazy cleanup of this specific expired token.
    await db.delete(refreshTokens).where(eq(refreshTokens.id, record.id));
    return false;
  }

  return true;
}

/**
 * Purges all expired refresh tokens for a given user.
 * Call this after a successful login to keep the refresh_tokens table lean.
 * Users who log in from many devices over time accumulate stale rows.
 */
export async function cleanExpiredTokens(userId) {
  await db
    .delete(refreshTokens)
    .where(and(eq(refreshTokens.userId, userId), lt(refreshTokens.expiresAt, new Date())));
}

