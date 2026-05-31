import { verifyAccessToken } from "../lib/jwt.js";
import { UnauthorizedError } from "../lib/errors.js";
import { createCoalescingCache } from "../lib/cache.js";
import { findUserTokenVersion } from "../modules/auth/auth.repository.js";

const tokenVersionCache = createCoalescingCache(60 * 1000);

/** JWT authentication middleware */
export async function authMiddleware(req, _res, next) {
  // Try to get token from cookies first, then fallback to Authorization header.
  let token = req.cookies?.accessToken;

  if (!token) {
    const header = req.headers.authorization;
    if (header && header.startsWith("Bearer ")) {
      token = header.slice(7);
    }
  }

  if (!token) {
    throw new UnauthorizedError("Missing authentication token");
  }

  try {
    const payload = verifyAccessToken(token);

    const currentTv = await tokenVersionCache.getOrBuild(`tv:${payload.id}`, () =>
      findUserTokenVersion(payload.id)
    );
    if ((payload.tv ?? 0) !== currentTv) {
      throw new UnauthorizedError("Session invalidated. Please sign in again.");
    }

    req.user = {
      id: payload.id,
      email: payload.email,
      role: payload.role,
      instituteId: payload.instituteId,
    };

    next();
  } catch (err) {
    // Differentiate expired vs invalid tokens for better client-side UX.
    // Both result in 401, but the message helps clients decide whether to
    // silently refresh (expired) or redirect to login (truly invalid).
    if (err.name === "TokenExpiredError") {
      throw new UnauthorizedError("Token expired");
    }
    throw new UnauthorizedError("Invalid token");
  }
}
