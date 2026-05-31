import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";

/**
 * ProtectedRoute — Wraps routes that require authentication.
 * Redirects to /login if user is not authenticated.
 * Redirects to /verify-email if user is authenticated but email is not verified.
 * Redirects to /onboarding if user is authenticated but lacks an instituteId.
 */
export default function ProtectedRoute() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Force email verification before accessing any protected route
  if (!user?.isVerified) {
    return <Navigate to="/verify-email" state={{ email: user?.email }} replace />;
  }

  // Allow them to visit the onboarding page even without an instituteId
  if (!user?.instituteId && location.pathname !== "/onboarding") {
    return <Navigate to="/onboarding" replace />;
  }

  // Ensure only OWNER can access the web app
  if (user?.role !== ROLES.OWNER) {
    return <Navigate to="/login" replace state={{ wrongPortal: true }} />;
  }

  return <Outlet />;
}
