import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, ArrowRight, ShieldCheck, Loader2, AlertCircle } from "lucide-react";
import { LinclyLogo, AuthSideBanner } from "@lincly/ui-kit";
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
    <div className="min-h-screen bg-black flex w-full font-sans" id="portal-forgot-password-page">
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
                <ShieldCheck size={26} className="text-white/70" />
              </div>
              <p className="text-[10px] font-semibold tracking-wider text-white/50 uppercase mb-1.5">
                Password Reset
              </p>
              <h1 className="text-[32px] font-semibold text-white leading-tight tracking-tight mb-2">
                Forgot your password?
              </h1>
              <p className="text-white/35 text-[15px] font-light">
                Enter your account email and we&apos;ll send a 6-digit reset code.
              </p>
            </div>

            {/* Form state */}
            <form className="space-y-5" onSubmit={handleSubmit} id="portal-forgot-password-form">
                {errorMessage && (
                  <div className="flex gap-2 items-start p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    <p className="font-medium">{errorMessage}</p>
                  </div>
                )}

                <div className="space-y-2">
                  <label htmlFor="portal-forgot-email" className="text-sm font-medium text-white/50 block">
                    Email Address
                  </label>
                  <div className="relative group">
                    <Mail
                      size={17}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors pointer-events-none"
                    />
                    <input
                      id="portal-forgot-email"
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
                  id="portal-forgot-password-submit-btn"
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

            <p className="text-center text-sm text-white/35 mt-7 font-light">
              <Link
                to="/login"
                className="text-white/50 hover:text-white transition-colors"
                id="portal-forgot-back-link"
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
