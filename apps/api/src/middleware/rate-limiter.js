import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "../lib/redis.js";
import rateLimit from "express-rate-limit";

// ─────────────────────────────────────────────────────────────────────────────
// Strategy
// ─────────────────────────────────────────────────────────────────────────────
// When Upstash Redis is configured (production) we use @upstash/ratelimit with
// a sliding-window algorithm.  The counter lives in Redis and is shared across
// ALL PM2 cluster workers — the limit is enforced globally, not per-process.
//
// When Redis is NOT configured (local dev / CI) we fall back to express-rate-limit
// with the default in-memory store.  This is safe when running a single process.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Build an Express middleware that rate-limits by IP using Upstash Redis
 * when available, otherwise falls back to express-rate-limit (memory store).
 *
 * @param {object} opts
 * @param {number}  opts.requests   — number of requests allowed in the window
 * @param {string}  opts.window     — Upstash window string e.g. "1 m", "15 m", "1 h"
 * @param {number}  opts.windowMs   — fallback window in ms for express-rate-limit
 * @param {string}  opts.message    — human-readable error message on 429
 * @param {string}  opts.prefix     — unique key prefix to namespace limiters in Redis
 */
function createLimiter({ requests, window: windowStr, windowMs, message, prefix, failClosed = false }) {
  // ── Redis path (production / cluster-safe) ──────────────────────────────
  if (redis) {
    const limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(requests, windowStr),
      prefix:  `ratelimit:${prefix}`,
      analytics: false,
    });

    return async (req, res, next) => {
      try {
        const identifier = req.ip ?? "unknown";
        const { success, limit, remaining, reset } = await limiter.limit(identifier);

        res.setHeader("RateLimit-Limit",     limit);
        res.setHeader("RateLimit-Remaining", remaining);
        res.setHeader("RateLimit-Reset",     Math.ceil(reset / 1000));

        if (!success) {
          return res.status(429).json({
            success: false,
            error: { code: "RATE_LIMIT", message },
          });
        }
        next();
      } catch (err) {
        if (failClosed) {
          return res.status(503).json({
            success: false,
            error: { code: "RATE_LIMIT_UNAVAILABLE", message: "Service temporarily unavailable. Please try again." },
          });
        }
        next();
      }
    };
  }

  // ── Memory fallback (dev / single process only) ─────────────────────────
  return rateLimit({
    windowMs,
    max: requests,
    standardHeaders: true,
    legacyHeaders:   false,
    message: {
      success: false,
      error: { code: "RATE_LIMIT", message },
    },
  });
}

// ─── Global API limiter — all /api/* routes ───────────────────────────────────
// 300 requests / 1 minute per IP
export const apiLimiter = createLimiter({
  requests:  300,
  window:    "1 m",
  windowMs:  60 * 1000,
  message:   "Too many requests. Please slow down.",
  prefix:    "api",
});

// ─── Login limiter — POST /auth/login ────────────────────────────────────────
// 7 attempts / 15 minutes per IP
export const loginLimiter = createLimiter({
  requests:  7,
  window:    "15 m",
  windowMs:  15 * 60 * 1000,
  message:   "Too many login attempts. Please try again after 15 minutes.",
  prefix:    "login",
  failClosed: true,
});

// ─── Register limiter — POST /auth/register ───────────────────────────────────
// 5 registrations / 1 hour per IP
export const registerLimiter = createLimiter({
  requests:  5,
  window:    "1 h",
  windowMs:  60 * 60 * 1000,
  message:   "Too many registration attempts. Please try again later.",
  prefix:    "register",
  failClosed: true,
});

// ─── OTP verify limiter — POST /auth/verify, /auth/login/verify-otp ──────────
// 5 verifications / 10 minutes per IP
export const verifyLimiter = createLimiter({
  requests:  5,
  window:    "10 m",
  windowMs:  10 * 60 * 1000,
  message:   "Too many verification attempts. Please try again after 10 minutes.",
  prefix:    "verify",
  failClosed: true,
});

// ─── Forgot-password limiter ──────────────────────────────────────────────────
// 5 requests / 15 minutes per IP
export const forgotPasswordLimiter = createLimiter({
  requests:  5,
  window:    "15 m",
  windowMs:  15 * 60 * 1000,
  message:   "Too many password reset requests. Please try again after 15 minutes.",
  prefix:    "forgot-pw",
  failClosed: true,
});

export const refreshLimiter = createLimiter({
  requests:  10,
  window:    "15 m",
  windowMs:  15 * 60 * 1000,
  message:   "Too many session refresh attempts. Please try again later.",
  prefix:    "refresh",
  failClosed: true,
});

export const publicPaymentLimiter = createLimiter({
  requests:  5,
  window:    "15 m",
  windowMs:  15 * 60 * 1000,
  message:   "Too many checkout attempts. Please try again after 15 minutes.",
  prefix:    "public-pay",
  failClosed: true,
});

// ─── WhatsApp connect / disconnect limiter ────────────────────────────────────
// 5 OAuth connect/disconnect operations per 15 minutes per IP.
// These hit Meta's API and involve expensive token exchanges — keep tight.
export const whatsappConnectLimiter = createLimiter({
  requests:  5,
  window:    "15 m",
  windowMs:  15 * 60 * 1000,
  message:   "Too many WhatsApp connection attempts. Please wait 15 minutes before trying again.",
  prefix:    "whatsapp-connect",
  failClosed: true,
});

// ─── Student invite join limiter — POST /institutes/invite/:code/join ─────────
// Fix #6: public unauthenticated endpoint that creates DB records — must be rate-limited.
// 5 join requests / 15 minutes per IP to prevent fake-account flooding.
export const inviteJoinLimiter = createLimiter({
  requests:  5,
  window:    "15 m",
  windowMs:  15 * 60 * 1000,
  message:   "Too many join attempts. Please wait 15 minutes before trying again.",
  prefix:    "invite-join",
  failClosed: true,
});
