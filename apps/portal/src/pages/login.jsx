import { useState, useEffect } from "react";
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { LinclyLogo, AuthSideBanner } from "@lincly/ui-kit";
import { useLoginMutation } from "@/hooks/useAuth";
import { saveLoginOtpCredentials } from "@/lib/login-otp-session";


export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [forbiddenMsg, setForbiddenMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  const { mutate: tryLogin, isPending: loading, error } = useLoginMutation();

  const errorMessage = error
    ? error.response?.data?.error?.code === "EMAIL_NOT_VERIFIED"
      ? null
      : error.response?.data?.error?.message || "An error occurred during login"
    : null;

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

  const handleLogin = (e) => {
    e.preventDefault();
    setForbiddenMsg(null);
    tryLogin(
      { email, password },
      {
        onSuccess: (payload) => {
          const role = payload?.data?.role || payload?.role;
          if (role?.toLowerCase() === "owner") {
            setForbiddenMsg("Invalid email or password");
            setTimeout(() => setForbiddenMsg(null), 3000);
            return;
          }
          // Credentials accepted — OTP was sent, proceed to the OTP step.
          const serverEmail = payload?.data?.email || email;
          saveLoginOtpCredentials(serverEmail, password);
          navigate("/login/otp", { state: { email: serverEmail } });
        },
        onError: (err) => {
          if (err.response?.data?.error?.code === "EMAIL_NOT_VERIFIED") {
            const userEmail = err.response.data.error.email || email;
            navigate("/verify-email", { state: { email: userEmail } });
          }
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-black flex w-full font-sans animate-fade-in" id="portal-login-page">
      <div className="w-full lg:w-[40%] flex flex-col relative z-10 border-r border-white/5 bg-black">
        <nav className="relative z-10 flex items-center justify-between px-6 sm:px-12 pt-8 pb-4">
          <Link to="/login">
            <LinclyLogo size={32} />
          </Link>
        </nav>

        <main className="flex-1 flex items-center justify-center px-6 sm:px-12 pt-4 pb-10 mt-8 lg:mt-0">
          <div className="w-full max-w-[420px] animate-fade-in-up">
            <div className="mb-8">
              <p className="text-[10px] font-bold tracking-wider text-white/35 uppercase mb-1.5">Classroom</p>
              <h1 className="text-[32px] font-semibold text-white leading-tight tracking-tight mb-2">
                Welcome back
              </h1>
              <p className="text-white/35 text-[15px] font-light">
                Sign in as a teacher or student with your institute email
              </p>
            </div>

            <form className="space-y-5" onSubmit={handleLogin} id="portal-login-form">
              {successMsg && (
                <div className="flex items-start gap-2.5 p-3 bg-accent-400/10 border border-accent-400/20 rounded-lg animate-fade-in">
                  <CheckCircle2 size={15} className="text-accent-400 mt-0.5 shrink-0" />
                  <p className="text-accent-400 text-sm font-medium">{successMsg}</p>
                </div>
              )}

              {forbiddenMsg && (
                <div className="flex items-start gap-2.5 p-3 bg-red-500/10 border border-red-500/20 rounded-lg animate-fade-in">
                  <AlertCircle size={15} className="text-red-400 mt-0.5 shrink-0" />
                  <p className="text-red-400 text-sm font-medium">{forbiddenMsg}</p>
                </div>
              )}

              {errorMessage && (
                <div className="flex items-start gap-2.5 p-3 bg-red-500/10 border border-red-500/20 rounded-lg animate-fade-in">
                  <AlertCircle size={15} className="text-red-400 mt-0.5 shrink-0" />
                  <p className="text-red-400 text-sm font-medium">{errorMessage}</p>
                </div>
              )}

              <div className="space-y-2">
                <label htmlFor="portal-login-email" className="text-sm font-medium text-white/50 block">
                  Email Address
                </label>
                <div className="relative group">
                  <Mail
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors pointer-events-none"
                  />
                  <input
                    id="portal-login-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    className="w-full pl-11 pr-4 py-3 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all duration-300"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="portal-login-password" className="text-sm font-medium text-white/50 block">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => navigate("/forgot-password")}
                    className="text-xs text-white/40 hover:text-white font-medium transition-colors cursor-pointer"
                    id="portal-forgot-password-link"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative group">
                  <Lock
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors pointer-events-none"
                  />
                  <input
                    id="portal-login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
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

              <button
                type="submit"
                id="portal-login-submit-btn"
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


            <div className="mt-6">
              <a
                href={import.meta.env.VITE_WEB_URL || "https://lincly.me/login"}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-medium text-sm border border-white/10 bg-white/[0.02] text-white/60 hover:text-white hover:bg-white/5 transition-all duration-300 active:scale-[0.98]"
              >
                Login as Institute Owner
              </a>
            </div>

            <p className="text-center text-sm text-white/35 mt-6 font-light">
              Need an account?{" "}
              <span className="text-white/50 font-semibold">Ask your institute to invite you.</span>
            </p>
          </div>
        </main>
      </div>

      <AuthSideBanner variant="classroom" />
    </div>
  );
}
