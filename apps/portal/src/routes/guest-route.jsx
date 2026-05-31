import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";

const PORTAL_ROLES = new Set([ROLES.TEACHER, ROLES.STUDENT]);

export default function GuestRoute() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  if (isAuthenticated && user && PORTAL_ROLES.has(user.role) && user.isVerified) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
