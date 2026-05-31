import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, ShieldCheck, Loader2 } from "lucide-react";
import { LinclyLogo } from "@lincly/ui-kit";
import { useVerifyEmailMutation } from "@/hooks/useAuth";
import { useAuthStore } from "@/stores/auth-store";
import { ROLES } from "@lincly/shared/constants";

const PORTAL_ROLES = new Set([ROLES.TEACHER, ROLES.STUDENT]);

export default function VerifyEmailPage() {
  const [otp, setOtp] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email;
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);

  const { mutate: verifyEmail, isPending: loading, error } = useVerifyEmailMutation();
  const errorMessage = error ? error.response?.data?.error?.message || "Verification failed" : null;

  const handleVerify = (e) => {
    e.preventDefault();
    if (!email) return;
    verifyEmail(
      { email, otp },
      {
        onSuccess: () => {
          if (isAuthenticated) {
            updateUser({ isVerified: true });
            if (user && PORTAL_ROLES.has(user.role)) {
              navigate("/dashboard");
            } else {
              navigate("/login");
            }
          } else {
            navigate("/login");
          }
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-black flex flex-col" id="portal-verify-email-page">
      <nav className="relative z-10 flex items-center justify-between px-6 sm:px-12 pt-8 pb-4" id="portal-verify-nav">
        <Link to="/">
          <LinclyLogo size={32} />
        </Link>
      </nav>

      <main className="flex-1 flex items-center justify-center px-6 pb-10">
        <div className="w-full max-w-[420px] animate-fade-in-up">
          <div className="mb-8 text-center">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/10">
              <ShieldCheck size={28} className="text-white/70" />
            </div>
            <h1 className="text-[32px] font-semibold text-white leading-tight tracking-tight mb-2">
              Check your email
            </h1>
            <p className="text-white/35 text-[15px] font-light">
              We&apos;ve sent a 6-digit verification code to your email address.
            </p>
          </div>

          <form className="space-y-6" onSubmit={handleVerify} id="portal-verify-form">
            {errorMessage && <p className="text-white/50 text-sm text-center">{errorMessage}</p>}
            {!email && <p className="text-white/50 text-sm text-center">Missing email. Return to sign in.</p>}
            <div className="space-y-2">
              <div className="relative group">
                <input
                  id="portal-verify-otp"
                  type="text"
                  maxLength={6}
                  placeholder="000000"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
                  autoComplete="one-time-code"
                  className="w-full px-4 py-4 bg-white/[0.02] border border-white/8 rounded-lg text-2xl text-center tracking-[0.5em] font-medium text-white placeholder:text-white/10 outline-none focus:border-white/20 transition-all duration-300"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !email}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-lg font-semibold text-sm bg-white text-black hover:bg-white/90 transition-all duration-300 cursor-pointer active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <>
                  Verify Account
                  <ArrowRight size={16} strokeWidth={2} />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-white/35 mt-8 font-light">
            Didn&apos;t receive the code?{" "}
            <button
              type="button"
              className="text-white/50 hover:text-white font-medium transition-colors cursor-pointer ml-1"
            >
              Resend
            </button>
          </p>
        </div>
      </main>

      <div className="h-px w-full bg-white/5" />
      <footer className="py-4 text-center">
        <p className="text-xs text-white/20 font-light">© 2026 Lincly. All rights reserved.</p>
      </footer>
    </div>
  );
}
