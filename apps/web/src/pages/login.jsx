import { useState, useEffect } from "react";
import {
  GraduationCap,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ExternalLink
} from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { LinclyLogo, AuthSideBanner } from "@lincly/ui-kit";
import { useLoginMutation } from "@/hooks/useAuth";
import { saveLoginOtpCredentials } from "@/lib/login-otp-session";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [successMsg, setSuccessMsg] = useState(null);
  const [forbiddenMsg, setForbiddenMsg] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  const { mutate: login, isPending: loading, error } = useLoginMutation();

  useEffect(() => {
    let timer;
    if (location.state?.wrongPortal) {
      setForbiddenMsg("Invalid email or password");
      timer = setTimeout(() => setForbiddenMsg(null), 3000);
    }
    if (location.state?.successMsg) {
      setSuccessMsg(location.state.successMsg);
      timer = setTimeout(() => setSuccessMsg(null), 3000);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [location.state?.wrongPortal, location.state?.successMsg]);
  const errorMessage = error
    ? (error.response?.data?.error?.code === "EMAIL_NOT_VERIFIED"
        ? null // handled by redirect below
        : error.response?.data?.error?.message || "An error occurred during login")
    : null;

  const handleLogin = (e) => {
    e.preventDefault();
    login(
      { email, password },
      {
        onSuccess: (payload) => {
          const role = payload?.data?.role || payload?.role;
          if (role?.toLowerCase() !== "owner") {
            setForbiddenMsg("Invalid email or password");
            setTimeout(() => setForbiddenMsg(null), 3000);
            return;
          }
          // Credentials accepted — OTP sent, proceed to second step.
          const serverEmail = payload?.data?.email || email;
          saveLoginOtpCredentials(serverEmail, password);
          navigate("/login/otp", { state: { email: serverEmail } });
        },
        onError: (err) => {
          // If email not verified, redirect to verify-email page
          if (err.response?.data?.error?.code === "EMAIL_NOT_VERIFIED") {
            const userEmail = err.response.data.error.email || email;
            navigate("/verify-email", { state: { email: userEmail } });
          }
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-black flex w-full font-sans" id="login-page">
      {/* ── Left Side: Auth Form ── */}
      <div className="w-full lg:w-[40%] flex flex-col relative z-10 border-r border-white/5 bg-black">
        {/* Nav Bar */}
        <nav className="relative z-10 flex items-center justify-between px-6 sm:px-12 pt-8 pb-4">
          <Link to="/">
            <LinclyLogo size={32} />
          </Link>
        </nav>

        {/* Main Form Content */}
        <main className="flex-1 flex items-center justify-center px-6 sm:px-12 pt-4 pb-10 mt-8 lg:mt-0">
          <div className="w-full max-w-[420px] animate-fade-in-up">
            <div className="mb-8">
              <h1 className="text-[32px] font-semibold text-white leading-tight tracking-tight mb-2">
                Welcome back
              </h1>
              <p className="text-white/35 text-[15px] font-light">
                Sign in to manage your tuition institute
              </p>
            </div>

            <form className="space-y-5" onSubmit={handleLogin} id="login-form">
              {successMsg && (
                <div className="flex items-start gap-2.5 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                  <CheckCircle2 size={15} className="text-emerald-400 mt-0.5 shrink-0" />
                  <p className="text-emerald-400 text-sm font-medium">{successMsg}</p>
                </div>
              )}

              {forbiddenMsg && (
                <div className="flex items-start gap-2.5 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                  <AlertCircle size={15} className="text-red-400 mt-0.5 shrink-0" />
                  <p className="text-red-400 text-sm font-medium">{forbiddenMsg}</p>
                </div>
              )}

              {errorMessage && (
                <div className="flex items-start gap-2.5 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                  <AlertCircle size={15} className="text-red-400 mt-0.5 shrink-0" />
                  <p className="text-red-400 text-sm font-medium">{errorMessage}</p>
                </div>
              )}
              
              {/* Email */}
              <div className="space-y-2">
                <label htmlFor="login-email" className="text-sm font-medium text-white/50 block">
                  Email Address
                </label>
                <div className="relative group">
                  <Mail size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="new-password"
                    className="w-full pl-11 pr-4 py-3 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all duration-300"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="login-password" className="text-sm font-medium text-white/50 block">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => navigate("/forgot-password")}
                    className="text-xs text-white/40 hover:text-white font-medium transition-colors cursor-pointer"
                    id="forgot-password-link"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative group">
                  <Lock size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    className="w-full pl-11 pr-12 py-3 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all duration-300"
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

              {/* Submit */}
              <button
                type="submit"
                id="login-submit-btn"
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-semibold text-sm bg-white text-black hover:bg-white/90 transition-all duration-300 cursor-pointer active:scale-[0.98] mt-2"
                disabled={loading}
              >
                {loading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <>
                    Sign In
                    <ArrowRight size={16} strokeWidth={2} />
                  </>
                )}
              </button>

              {/* 2-step hint */}
              <p className="text-center text-[12px] text-white/25 mt-1">
                A verification code will be sent to your email after sign in.
              </p>
            </form>

            {/* Footer Links */}
            <div className="mt-6">
              <a
                href={import.meta.env.VITE_PORTAL_URL || "https://app.lincly.me/login"}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-medium text-sm border border-white/10 bg-white/[0.02] text-white/60 hover:text-white hover:bg-white/5 transition-all duration-300 active:scale-[0.98]"
              >
                <GraduationCap size={15} />
                Student / Teacher Portal
                <ExternalLink size={12} className="opacity-50" />
              </a>
            </div>
            
            <p className="text-center text-sm text-white/35 mt-6 font-light">
              Don&apos;t have an account?{" "}
              <Link to="/register" className="text-white/50 hover:text-white font-medium transition-colors cursor-pointer">
                Sign Up
              </Link>
            </p>
          </div>
        </main>
      </div>

      {/* ── Right Side: Marketing / Illustration ── */}
      <AuthSideBanner />
    </div>
  );
}
