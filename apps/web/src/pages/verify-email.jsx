import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, ShieldCheck, Loader2 } from "lucide-react";
import { LinclyLogo } from "@lincly/ui-kit";
import { useVerifyEmailMutation, useResendOtpMutation } from "@/hooks/useAuth";
import { useAuthStore } from "@/stores/auth-store";

const RESEND_COOLDOWN = 60; // seconds

export default function VerifyEmailPage() {
  const [otp, setOtp] = useState("");
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const [resendStatus, setResendStatus] = useState(null); // "sent" | "error" | null
  const timerRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email;
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const updateUser = useAuthStore((s) => s.updateUser);
  const storeLogin = useAuthStore((s) => s.login);

  const { mutate: verifyEmail, isPending: loading, error } = useVerifyEmailMutation();
  const { mutate: resendOtp, isPending: resending } = useResendOtpMutation();
  const errorMessage = error ? (error.response?.data?.error?.message || "Verification failed") : null;

  // Start the countdown as soon as the page mounts (OTP was just sent on register)
  useEffect(() => {
    startCountdown();
    return () => clearInterval(timerRef.current);
  }, []);

  function startCountdown() {
    clearInterval(timerRef.current);
    setCountdown(RESEND_COOLDOWN);
    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  const handleVerify = (e) => {
    e.preventDefault();
    if (!email) return;
    verifyEmail(
      { email, otp },
      {
        onSuccess: (payload) => {
          const user = payload?.data?.user ?? payload?.user;
          if (isAuthenticated) {
            // Already logged in (e.g. re-verified from dashboard)
            updateUser({ isVerified: true });
          } else if (user) {
            // API issued tokens via cookie — log into the store directly
            storeLogin(user);
          }
          navigate("/dashboard", { replace: true });
        },
      }
    );
  };

  const handleResend = () => {
    if (countdown > 0 || resending || !email) return;
    setResendStatus(null);
    resendOtp(
      { email },
      {
        onSuccess: () => {
          setResendStatus("sent");
          startCountdown();
        },
        onError: (err) => {
          const msg = err.response?.data?.error?.message || "";
          // Show cooldown message from server (60s rule) or generic error
          setResendStatus(msg.includes("60") ? "cooldown" : "error");
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-black flex flex-col" id="verify-email-page">
      {/* ── Nav Bar ── */}
      <nav className="relative z-10 flex items-center justify-between px-6 sm:px-12 pt-8 pb-4" id="verify-nav">
        <Link to="/">
          <LinclyLogo size={32} />
        </Link>
      </nav>

      {/* ── Main Content ── */}
      <main className="flex-1 flex items-center justify-center px-6 pb-10">
        <div className="w-full max-w-[420px] animate-fade-in-up">
          {/* ── Header ── */}
          <div className="mb-8 text-center">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/10">
              <ShieldCheck size={28} className="text-white/70" />
            </div>
            <h1 className="text-[32px] font-semibold text-white leading-tight tracking-tight mb-2">
              Check your email
            </h1>
            <p className="text-white/35 text-[15px] font-light">
              We&apos;ve sent a 6-digit verification code to{" "}
              {email ? <span className="text-white/60">{email}</span> : "your email address"}.
            </p>
          </div>

          {/* ── Form ── */}
          <form className="space-y-6" onSubmit={handleVerify} id="verify-form">
            {errorMessage && <p className="text-white/50 text-sm text-center">{errorMessage}</p>}
            {!email && <p className="text-white/30 text-sm text-center">Missing email address. Please register again.</p>}
            {/* OTP Input */}
            <div className="space-y-2">
              {email === "razorpay-test@lincly.app" && (
                <p className="text-emerald-400/80 text-sm text-center pb-2">Test OTP: 123456</p>
              )}
              <div className="relative group">
                <input
                  id="verify-otp"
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

            {/* Submit */}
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

          {/* ── Resend ── */}
          <div className="mt-8 text-center space-y-1">
            <p className="text-sm text-white/35 font-light">
              Didn&apos;t receive the code?{" "}
              <button
                id="resend-otp-btn"
                type="button"
                onClick={handleResend}
                disabled={countdown > 0 || resending || !email}
                className="ml-1 font-medium transition-colors disabled:cursor-not-allowed disabled:text-white/20 enabled:text-white/50 enabled:hover:text-white enabled:cursor-pointer"
              >
                {resending ? (
                  <span className="inline-flex items-center gap-1">
                    <Loader2 size={12} className="animate-spin" /> Sending…
                  </span>
                ) : countdown > 0 ? (
                  `Resend in ${countdown}s`
                ) : (
                  "Resend"
                )}
              </button>
            </p>
            {/* Inline feedback */}
            {resendStatus === "sent" && (
              <p className="text-xs text-emerald-400/80">A new code has been sent to your email.</p>
            )}
            {resendStatus === "error" && (
              <p className="text-xs text-red-400/80">Failed to resend. Please try again.</p>
            )}
            {resendStatus === "cooldown" && (
              <p className="text-xs text-amber-400/80">Please wait 60 seconds before requesting a new code.</p>
            )}
          </div>
        </div>
      </main>

      {/* ── Bottom subtle line ── */}
      <div className="h-px w-full bg-white/5" />
      <footer className="py-4 text-center">
        <p className="text-xs text-white/20 font-light">© 2026 Lincly. All rights reserved.</p>
      </footer>
    </div>
  );
}

