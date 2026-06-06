import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, KeyRound, RefreshCw, Loader2, AlertCircle } from "lucide-react";
import { LinclyLogo, AuthSideBanner } from "@lincly/ui-kit";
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
    <div className="min-h-screen bg-black flex w-full font-sans" id="portal-reset-password-page">
      {/* Left panel */}
      <div className="w-full lg:w-[40%] flex flex-col relative z-10 border-r border-white/5 bg-black">
        <nav className="relative z-10 flex items-center justify-between px-6 sm:px-12 pt-8 pb-4">
          <Link to="/login">
            <LinclyLogo size={32} />
          </Link>
        </nav>

        <main className="flex-1 flex items-center justify-center px-6 sm:px-12 pt-4 pb-10 mt-8 lg:mt-0">
          <div className="w-full max-w-[420px] animate-fade-in-up">
            {/* Header */}
            <div className="mb-8">
              <div className="w-14 h-14 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center mb-6">
                <KeyRound size={26} className="text-white/70" />
              </div>
              <p className="text-xs font-semibold tracking-wider text-white/40 uppercase mb-2">
                Set new password
              </p>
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

            <form className="space-y-5" onSubmit={handleSubmit} id="portal-reset-password-form">
              {(errorMessage || validationError) && (
                <div className="flex gap-2 items-start p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  <p className="font-medium">{validationError || errorMessage}</p>
                </div>
              )}

              {!email && !otp && (
                <div className="flex gap-2 items-start p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  <p className="font-medium">
                    Session expired.{" "}
                    <Link to="/forgot-password" className="underline hover:text-red-300">
                      Request a new reset code.
                    </Link>
                  </p>
                </div>
              )}

              {/* New password */}
              <div className="space-y-2">
                <label htmlFor="portal-reset-new-password" className="text-sm font-medium text-white/50 block">
                  New Password
                </label>
                <div className="relative group">
                  <input
                    id="portal-reset-new-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Min. 8 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    autoComplete="new-password"
                    className="w-full pl-4 pr-12 py-3 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all duration-300"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20 hover:text-white transition-colors cursor-pointer"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {/* Confirm password */}
              <div className="space-y-2">
                <label htmlFor="portal-reset-confirm-password" className="text-sm font-medium text-white/50 block">
                  Confirm Password
                </label>
                <div className="relative group">
                  <input
                    id="portal-reset-confirm-password"
                    type={showConfirm ? "text" : "password"}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    className="w-full pl-4 pr-12 py-3 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all duration-300"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20 hover:text-white transition-colors cursor-pointer"
                    aria-label={showConfirm ? "Hide password" : "Show password"}
                  >
                    {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                id="portal-reset-password-submit-btn"
                disabled={resetting || !email || !otp || !newPassword || !confirmPassword}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-semibold text-sm bg-white text-black hover:bg-white/90 transition-all duration-300 cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mt-2"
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
                id="portal-reset-back-link"
              >
                ← Back to sign in
              </Link>
            </p>
          </div>
        </main>
      </div>

      <AuthSideBanner variant="classroom" />
    </div>
  );
}
