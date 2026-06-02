import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, ShieldCheck, RefreshCw, Loader2 } from "lucide-react";
import { LinclyLogo } from "@lincly/ui-kit";
import { useVerifyLoginOtpMutation, useLoginMutation } from "@/hooks/useAuth";
import { useAuthStore } from "@/stores/auth-store";
import {
  getLoginOtpCredentials,
  clearLoginOtpCredentials,
} from "@/lib/login-otp-session";

const RESEND_COOLDOWN = 30; // seconds

export default function LoginOtpPage() {
  const [otp, setOtp] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendSuccess, setResendSuccess] = useState(false);
  const cooldownRef = useRef(null);

  const location = useLocation();
  const navigate = useNavigate();
  const stored = getLoginOtpCredentials();
  const email = location.state?.email || stored.email;
  const password = stored.password;

  const login = useAuthStore((s) => s.login);

  const { mutate: verifyOtp, isPending: verifying, error } = useVerifyLoginOtpMutation();
  const { mutate: resendLogin, isPending: resending } = useLoginMutation();

  const errorMessage = error ? error.response?.data?.error?.message || "Verification failed" : null;

  // Start cooldown timer when component mounts (OTP was already sent by login step)
  useEffect(() => {
    startCooldown();
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startCooldown() {
    setResendCooldown(RESEND_COOLDOWN);
    setResendSuccess(false);
    if (cooldownRef.current) clearInterval(cooldownRef.current);
    cooldownRef.current = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(cooldownRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  const handleVerify = (e) => {
    e.preventDefault();
    if (!email) return;
    verifyOtp(
      { email, otp },
      {
        onSuccess: (payload) => {
          const user = payload?.data?.user ?? payload?.user;
          if (user) login(user);
          clearLoginOtpCredentials();
          navigate("/dashboard", { replace: true });
        },
      }
    );
  };

  const handleResend = () => {
    if (!email || !password || resendCooldown > 0 || resending) return;
    resendLogin(
      { email, password },
      {
        onSuccess: () => {
          setOtp("");
          setResendSuccess(true);
          startCooldown();
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-black flex flex-col" id="login-otp-page">
      <nav className="relative z-10 flex items-center justify-between px-6 sm:px-12 pt-8 pb-4" id="login-otp-nav">
        <Link to="/">
          <LinclyLogo size={32} />
        </Link>
      </nav>

      <main className="flex-1 flex items-center justify-center px-6 pb-10">
        <div className="w-full max-w-[420px] animate-fade-in-up">
          {/* Header */}
          <div className="mb-8 text-center">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/10">
              <ShieldCheck size={28} className="text-white/70" />
            </div>
            <h1 className="text-[32px] font-semibold text-white leading-tight tracking-tight mb-2">
              Check your email
            </h1>
            <p className="text-white/35 text-[15px] font-light">
              We sent a 6-digit code to{" "}
              {email ? (
                <span className="text-white font-medium">{email}</span>
              ) : (
                "your email"
              )}
              . Enter it to complete sign in.
            </p>
          </div>

          {/* Form */}
          <form className="space-y-6" onSubmit={handleVerify} id="login-otp-form">
            {errorMessage && (
              <p className="text-white/50 text-sm text-center">{errorMessage}</p>
            )}

            {resendSuccess && (
              <p className="text-white/80 text-sm text-center">
                A new code has been sent to your email.
              </p>
            )}

            {!email && (
              <p className="text-white/40 text-sm text-center">
                Session expired.{" "}
                <Link to="/login" className="underline text-white hover:text-white/85">
                  Return to sign in.
                </Link>
              </p>
            )}

            <div className="space-y-2">
              {email === "razorpay-test@lincly.app" && (
                <p className="text-emerald-400/80 text-sm text-center pb-2">Test OTP: 123456</p>
              )}
              <div className="relative group">
                <input
                  id="login-otp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
                  autoComplete="one-time-code"
                  autoFocus
                  className="w-full px-4 py-4 bg-white/[0.02] border border-white/8 rounded-lg text-2xl text-center tracking-[0.5em] font-medium text-white placeholder:text-white/10 outline-none focus:border-white/20 transition-all duration-300"
                />
              </div>
            </div>

            <button
              type="submit"
              id="login-otp-submit-btn"
              disabled={verifying || !email || otp.length < 6}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-lg font-semibold text-sm bg-white text-black hover:bg-white/90 transition-all duration-300 cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {verifying ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <>
                  Verify & Sign In
                  <ArrowRight size={16} strokeWidth={2} />
                </>
              )}
            </button>
          </form>

          {/* Resend */}
          <p className="text-center text-sm text-white/35 mt-8 font-light">
            Didn&apos;t receive the code?{" "}
            {resendCooldown > 0 ? (
              <span className="text-white/20 ml-1">Resend in {resendCooldown}s</span>
            ) : (
              <button
                type="button"
                id="login-otp-resend-btn"
                onClick={handleResend}
                disabled={resending || !password}
                className="text-white/50 hover:text-white font-medium transition-colors cursor-pointer ml-1 inline-flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {resending ? (
                  <>
                    <RefreshCw size={13} className="animate-spin" />
                    Sending...
                  </>
                ) : (
                  "Resend"
                )}
              </button>
            )}
          </p>

          <p className="text-center text-sm text-white/25 mt-4 font-light">
            <Link
              to="/login"
              className="text-white/40 hover:text-white transition-colors"
              id="login-otp-back-link"
            >
              ← Back to sign in
            </Link>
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
