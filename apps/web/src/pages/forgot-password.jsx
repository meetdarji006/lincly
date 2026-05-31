import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, ArrowRight, ShieldCheck, Loader2 } from "lucide-react";
import { LinclyLogo } from "@lincly/ui-kit";
import { useForgotPasswordMutation } from "@/hooks/useAuth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const navigate = useNavigate();

  const { mutate: requestReset, isPending: loading, error } = useForgotPasswordMutation();
  const errorMessage = error ? error.response?.data?.error?.message || "Something went wrong" : null;

  const handleSubmit = (e) => {
    e.preventDefault();
    requestReset(
      { email },
      {
        onSuccess: () => {
          navigate("/forgot-password/otp", { state: { email } });
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-black flex flex-col" id="forgot-password-page">
      <nav className="relative z-10 flex items-center justify-between px-6 sm:px-12 pt-8 pb-4" id="forgot-password-nav">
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
              Forgot your password?
            </h1>
            <p className="text-white/35 text-[15px] font-light">
              Enter your account email and we&apos;ll send a 6-digit reset code.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit} id="forgot-password-form">
              {errorMessage && (
                <p className="text-white/50 text-sm text-center">{errorMessage}</p>
              )}

              <div className="space-y-2">
                <div className="relative group">
                  <Mail
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors pointer-events-none"
                  />
                  <input
                    id="forgot-password-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                    className="w-full pl-11 pr-4 py-3 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all duration-300"
                  />
                </div>
              </div>

              <button
                type="submit"
                id="forgot-password-submit-btn"
                disabled={loading || !email}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-semibold text-sm bg-white text-black hover:bg-white/90 transition-all duration-300 cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mt-2"
              >
                {loading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <>
                    Send Reset Code
                    <ArrowRight size={16} strokeWidth={2} />
                  </>
                )}
              </button>
            </form>

          <p className="text-center text-sm text-white/35 mt-8 font-light">
            <Link
              to="/login"
              className="text-white/50 hover:text-white transition-colors"
              id="forgot-password-back-link"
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
