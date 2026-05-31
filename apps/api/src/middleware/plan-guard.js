import { ForbiddenError, UnauthorizedError } from "../lib/errors.js";
import { getCachedSubscription as loadCachedSubscription } from "../lib/subscription-cache.js";
import { getCurrentSubscription, isPlanAtLeast, findOwnerByInstituteId } from "../modules/payments/payment.service.js";

export { invalidateSubscriptionCache } from "../lib/subscription-cache.js";

// ─────────────────────────────────────────────────────────────────────────────
// planGuard middleware
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Plan guard middleware — must be placed AFTER authMiddleware.
 *
 * Students and teachers are allowed through if their institute's owner
 * subscription is active.  Only checks the minimum plan tier for the `owner` role.
 *
 * FIX HIGH-03: rejects requests where instituteId is null (previously passed through silently).
 *
 * Usage:
 *   router.use(authMiddleware, planGuard("base"))
 *   router.get("/something", handler)
 */
export function planGuard(minimumPlan = "base") {
  return async (req, _res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError("Authentication required"));
    }

    try {
      const { instituteId, role } = req.user;

      // HIGH-03 FIX: Owners without an institute have no plan — block them.
      // (Students/teachers cannot exist without an institute so this only
      // affects newly registered owners who haven't completed onboarding yet.)
      if (!instituteId) {
        if (role === "owner") {
          return next(new ForbiddenError(
            "Please complete your institute setup before accessing this feature."
          ));
        }
        // Non-owners should always have an instituteId — reject as a safety net.
        return next(new ForbiddenError("Access denied: no institute associated with this account."));
      }

      const owner = await findOwnerByInstituteId(instituteId);
      if (!owner) {
        // Institute exists but no owner found — data inconsistency; deny access.
        return next(new ForbiddenError("Institute owner not found."));
      }

      const sub = await loadCachedSubscription(owner.id, () => getCurrentSubscription(owner.id));

      if (!sub || sub.status !== "active") {
        const isOwner = req.user.role === "owner";
        const message = isOwner
          ? "Your subscription has expired. Please renew your subscription to continue using Lincly."
          : "Your institute's subscription has expired. Please contact administration.";
        return next(new ForbiddenError(message));
      }

      // Check plan tier for owners only
      if (req.user.role === "owner" && !isPlanAtLeast(sub.plan.name, minimumPlan)) {
        return next(
          new ForbiddenError(
            `This feature requires the '${minimumPlan}' plan or higher. Please upgrade your subscription.`
          )
        );
      }

      // Attach subscription to request for downstream use
      req.subscription = sub;
      next();
    } catch (err) {
      next(err);
    }
  };
}
