import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, KeyRound, RefreshCw, Loader2 } from "lucide-react";
import { LinclyLogo } from "@lincly/ui-kit";
import { useResetPasswordMutation, useForgotPasswordMutation } from "@/hooks/useAuth";

const RESEND_COOLDOWN = 30;

export default function ResetPasswordPage() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [validationError, setValidationError] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email;
  const otp = location.state?.otp;

  const { mutate: resetPassword, isPending: resetting, error } = useResetPasswordMutation();

  const errorMessage = error ? error.response?.data?.error?.message || "Reset failed" : null;



  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError(null);

    if (newPassword.length < 8) {
      setValidationError("Password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setValidationError("Passwords do not match");
      return;
    }

    resetPassword(
      { email, otp, newPassword },
      {
        onSuccess: () => {
          navigate("/login", {
            state: { successMsg: "Password reset successfully. Please sign in with your new password." },
          });
        },
      }
    );
  };



  return (
    <div className="min-h-screen bg-black flex flex-col" id="reset-password-page">
      <nav className="relative z-10 flex items-center justify-between px-6 sm:px-12 pt-8 pb-4" id="reset-password-nav">
        <Link to="/">
          <LinclyLogo size={32} />
        </Link>
      </nav>

      <main className="flex-1 flex items-center justify-center px-6 pb-10">
        <div className="w-full max-w-[420px] animate-fade-in-up">
          {/* Header */}
          <div className="mb-8 text-center">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/10">
              <KeyRound size={28} className="text-white/70" />
            </div>
            <h1 className="text-[32px] font-semibold text-white leading-tight tracking-tight mb-2">
              Reset password
            </h1>
            <p className="text-white/35 text-[15px] font-light">
              Choose a new password for{" "}
              {email ? (
                <span className="text-white font-medium">{email}</span>
              ) : (
                "your account"
              )}.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit} id="reset-password-form">
            {(errorMessage || validationError) && (
              <p className="text-white/50 text-sm text-center">{validationError || errorMessage}</p>
            )}

            {!email && !otp && (
              <p className="text-white/30 text-sm text-center">
                Session expired.{" "}
                <Link to="/forgot-password" className="underline text-white hover:text-white/85">
                  Request a new reset code.
                </Link>
              </p>
            )}

            {/* New password */}
            <div className="relative group">
              <input
                id="reset-password-new"
                type={showPassword ? "text" : "password"}
                placeholder="New password (min. 8 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                className="w-full pl-4 pr-12 py-3 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all duration-300"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20 hover:text-white transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>

            {/* Confirm password */}
            <div className="relative group">
              <input
                id="reset-password-confirm"
                type={showConfirm ? "text" : "password"}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                className="w-full pl-4 pr-12 py-3 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all duration-300"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20 hover:text-white transition-colors cursor-pointer"
              >
                {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>

            <button
              type="submit"
              id="reset-password-submit-btn"
              disabled={resetting || !email || !otp || !newPassword || !confirmPassword}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-lg font-semibold text-sm bg-white text-black hover:bg-white/90 transition-all duration-300 cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {resetting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <>
                  Reset Password
                  <ArrowRight size={16} strokeWidth={2} />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-white/25 mt-4 font-light">
            <Link
              to="/login"
              className="text-white/40 hover:text-white transition-colors"
              id="reset-password-back-link"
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
