import { useEffect, useState } from "react";
import { getMeAPI } from "@/api/auth";
import { useAuthStore } from "@/stores/auth-store";

/**
 * Validates persisted auth against httpOnly cookies on load (P1-05).
 */
export default function AuthBootstrap({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const login = useAuthStore((s) => s.login);
  const logout = useAuthStore((s) => s.logout);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      if (!isAuthenticated) {
        if (!cancelled) setReady(true);
        return;
      }
      try {
        const payload = await getMeAPI();
        const user = payload?.data?.user ?? payload?.user;
        if (user) login(user);
        else logout();
      } catch {
        logout();
      } finally {
        if (!cancelled) setReady(true);
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, login, logout]);

  if (!ready) return null;
  return children;
}
