import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, ArrowRight, User, Loader2, AlertCircle } from "lucide-react";
import { LinclyLogo, AuthSideBanner } from "@lincly/ui-kit";
import { useRegisterMutation } from "@/hooks/useAuth";

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const navigate = useNavigate();

  const { mutate: register, isPending: loading, error } = useRegisterMutation();
  const errorMessage = error ? (error.response?.data?.error?.message || "An error occurred during registration") : null;

  const handleRegister = (e) => {
    e.preventDefault();
    if (!agreeTerms) {
      return; // Handled by required attribute on input, but good as fallback
    }
    register(
      { email, password, name },
      {
        onSuccess: () => navigate("/verify-email", { state: { email } }),
      }
    );
  };

  return (
    <div className="min-h-screen bg-black flex w-full font-sans" id="register-page">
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
                Create an Account
              </h1>
              <p className="text-white/35 text-[15px] font-light">
                Join Lincly and scale your tuition center
              </p>
            </div>

            <form className="space-y-5" onSubmit={handleRegister} id="register-form">
              {errorMessage && (
                <div className="flex items-start gap-2.5 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                  <AlertCircle size={15} className="text-red-400 mt-0.5 shrink-0" />
                  <p className="text-red-400 text-sm font-medium">{errorMessage}</p>
                </div>
              )}
              
              {/* Full Name */}
              <div className="space-y-2">
                <label htmlFor="register-name" className="text-sm font-medium text-white/50 block">
                  Full Name
                </label>
                <div className="relative group">
                  <User size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors pointer-events-none" />
                  <input
                    id="register-name"
                    type="text"
                    placeholder="John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="off"
                    className="w-full pl-11 pr-4 py-3 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all duration-300"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-2">
                <label htmlFor="register-email" className="text-sm font-medium text-white/50 block">
                  Email Address
                </label>
                <div className="relative group">
                  <Mail size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors pointer-events-none" />
                  <input
                    id="register-email"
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
                <label htmlFor="register-password" className="text-sm font-medium text-white/50 block">
                  Password
                </label>
                <div className="relative group">
                  <Lock size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-white transition-colors pointer-events-none" />
                  <input
                    id="register-password"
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
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20 hover:text-white transition-colors pointer"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {password && (
                  <div className="space-y-1.5 mt-1.5">
                    <div className="flex gap-1 h-1">
                      {[1, 2, 3, 4].map((step) => {
                        // Calculate score: 8+ chars = 1, upper case = 1, number = 1, special = 1
                        let score = 0;
                        if (password.length >= 8) score++;
                        if (/[A-Z]/.test(password)) score++;
                        if (/[0-9]/.test(password)) score++;
                        if (/[^A-Za-z0-9]/.test(password)) score++;
                        
                        const active = score >= step;
                        let colorClass = "bg-white/5";
                        if (active) {
                          if (score <= 1) colorClass = "bg-red-500/60";
                          else if (score === 2) colorClass = "bg-orange-500/60";
                          else if (score === 3) colorClass = "bg-yellow-500/60";
                          else colorClass = "bg-emerald-400/80";
                        }
                        return (
                          <div
                            key={step}
                            className={`flex-1 h-full rounded-full transition-colors duration-300 ${colorClass}`}
                          />
                        );
                      })}
                    </div>
                    <p className="text-[10px] text-white/40 font-light flex justify-between px-0.5">
                      <span>Password Strength</span>
                      <span className="font-medium">
                        {(() => {
                          let score = 0;
                          if (password.length >= 8) score++;
                          if (/[A-Z]/.test(password)) score++;
                          if (/[0-9]/.test(password)) score++;
                          if (/[^A-Za-z0-9]/.test(password)) score++;
                          
                          if (score <= 1) return "Weak";
                          if (score === 2) return "Medium";
                          if (score === 3) return "Strong";
                          return "Very Strong";
                        })()}
                      </span>
                    </p>
                  </div>
                )}
              </div>

              {/* Terms Checkbox */}
              <div className="flex items-start gap-3 mt-4">
                <div className="flex items-center h-5">
                  <input
                    id="agreeTerms"
                    type="checkbox"
                    required
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="w-4 h-4 rounded border-white/20 bg-white/5 text-white focus:ring-1 focus:ring-white/30 transition-colors"
                  />
                </div>
                <div className="text-sm text-white/50 font-light leading-snug">
                  <label htmlFor="agreeTerms">
                    I agree to the{" "}
                    <Link to="/terms" target="_blank" className="text-white hover:underline transition-all">
                      Terms of Service
                    </Link>{" "}
                    and{" "}
                    <Link to="/privacy" target="_blank" className="text-white hover:underline transition-all">
                      Privacy Policy
                    </Link>.
                  </label>
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-semibold text-sm bg-white text-black hover:bg-white/90 transition-all duration-300 cursor-pointer active:scale-[0.98] mt-2"
                disabled={loading}
              >
                {loading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <>
                    Create Account
                    <ArrowRight size={16} strokeWidth={2} />
                  </>
                )}
              </button>
            </form>

            {/* Footer Links */}
            <p className="text-center text-sm text-white/35 mt-8 font-light">
              Already have an account?{" "}
              <Link to="/login" className="text-white/50 hover:text-white font-medium transition-colors cursor-pointer">
                Sign In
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
