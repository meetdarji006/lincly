import { ForbiddenError, UnauthorizedError } from "../lib/errors.js";

/**
 * Role-based access control middleware.
 *
 * Must be placed AFTER `authMiddleware` — will throw UnauthorizedError
 * (not TypeError) if called without a populated req.user.
 */
export function roleGuard(...allowedRoles) {
  return (req, _res, next) => {
    // Guard against being called before authMiddleware.
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }

    const userRole = req.user.role;
    if (!userRole || !allowedRoles.includes(userRole)) {
      throw new ForbiddenError("Access Denied!");
    }

    next();
  };
}
