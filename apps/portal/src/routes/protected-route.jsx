import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";

const PORTAL_ROLES = new Set([ROLES.TEACHER, ROLES.STUDENT]);

/**
 * Teachers & students only (same cookie/session API as owner app).
 */
export default function ProtectedRoute() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!user?.isVerified) {
    return <Navigate to="/verify-email" state={{ email: user?.email }} replace />;
  }

  if (!PORTAL_ROLES.has(user?.role)) {
    return <Navigate to="/login" replace state={{ wrongPortal: true }} />;
  }

  return <Outlet />;
}
