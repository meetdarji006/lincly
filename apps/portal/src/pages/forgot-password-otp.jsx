import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, KeyRound, RefreshCw, Loader2, AlertCircle } from "lucide-react";
import { LinclyLogo, AuthSideBanner } from "@lincly/ui-kit";
import { useForgotPasswordMutation, useVerifyForgotPasswordOtpMutation } from "@/hooks/useAuth";

const RESEND_COOLDOWN = 30;

export default function ForgotPasswordOtpPage() {
  const [otp, setOtp] = useState("");
  const [resendCooldown, setResendCooldown] = useState(RESEND_COOLDOWN);
  const [resendSuccess, setResendSuccess] = useState(false);
  const cooldownRef = useRef(null);

  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email;

  const { mutate: verifyOtp, isPending: verifying, error } = useVerifyForgotPasswordOtpMutation();
  const { mutate: resendReset, isPending: resending } = useForgotPasswordMutation();

  const errorMessage = error ? error.response?.data?.error?.message || "Verification failed" : null;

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

  const handleSubmit = (e) => {
    e.preventDefault();

    verifyOtp(
      { email, otp },
      {
        onSuccess: () => {
          navigate("/reset-password", {
            state: { email, otp },
          });
        },
      }
    );
  };

  const handleResend = () => {
    if (!email || resendCooldown > 0 || resending) return;
    resendReset(
      { email },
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
    <div className="min-h-screen bg-black flex w-full font-sans" id="portal-forgot-otp-page">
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
                Verification
              </p>
              <h1 className="text-[32px] font-semibold text-white leading-tight tracking-tight mb-2">
                Enter reset code
              </h1>
              <p className="text-white/35 text-[15px] font-light">
                Enter the code sent to{" "}
                {email ? (
                  <span className="text-white font-medium">{email}</span>
                ) : (
                  "your email"
                )}
              </p>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit} id="portal-forgot-otp-form">
              {errorMessage && (
                <div className="flex gap-2 items-start p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  <p className="font-medium">{errorMessage}</p>
                </div>
              )}

              {resendSuccess && (
                <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
                  <p className="text-white/80 text-sm font-medium">A new reset code has been sent.</p>
                </div>
              )}

              {!email && (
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

              {/* OTP */}
              <div className="space-y-2">
                <label htmlFor="portal-forgot-otp" className="text-sm font-medium text-white/50 block">
                  Reset Code
                </label>
                <input
                  id="portal-forgot-otp"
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

              <button
                type="submit"
                id="portal-forgot-otp-submit-btn"
                disabled={verifying || !email || otp.length < 6}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-semibold text-sm bg-white text-black hover:bg-white/90 transition-all duration-300 cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mt-2"
              >
                {verifying ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <>
                    Verify Code
                    <ArrowRight size={16} strokeWidth={2} />
                  </>
                )}
              </button>
            </form>

            {/* Resend */}
            <div className="mt-7 text-center">
              <p className="text-sm text-white/35 font-light">
                Didn&apos;t receive the code?{" "}
                {resendCooldown > 0 ? (
                  <span className="text-white/20 ml-1">Resend in {resendCooldown}s</span>
                ) : (
                  <button
                    type="button"
                    id="portal-forgot-otp-resend-btn"
                    onClick={handleResend}
                    disabled={resending}
                    className="text-white/50 hover:text-white font-medium transition-colors cursor-pointer ml-1 inline-flex items-center gap-1 disabled:opacity-50"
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
            </div>

            <p className="text-center text-sm text-white/25 mt-4 font-light">
              <Link
                to="/forgot-password"
                className="text-white/40 hover:text-white transition-colors"
                id="portal-forgot-otp-back-link"
              >
                ← Back
              </Link>
            </p>
          </div>
        </main>
      </div>

      <AuthSideBanner variant="classroom" />
    </div>
  );
}
