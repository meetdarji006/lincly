import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Building2, ArrowRight, Loader2, User, Lock, Eye, EyeOff, AlertCircle, Check } from "lucide-react";
import { LinclyLogo } from "@lincly/ui-kit";
import { useCreateInstituteMutation } from "@/hooks/useInstitutes";
import { useAuthStore } from "@/stores/auth-store";
import { toast } from "@/stores/toast-store";

export default function OnboardingPage() {
  const user = useAuthStore((s) => s.user);
  const isPrePaid = user?.name === "Valued Customer";

  const [name, setName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const { mutate: createInstitute, isPending: loading, error } = useCreateInstituteMutation();
  const errorMessage = error ? (error.response?.data?.error?.message || "Failed to create academy") : null;

  const handleCreateInstitute = (e) => {
    e.preventDefault();
    if (isPrePaid) {
      if (!ownerName.trim()) {
        toast.error("Please enter your full name");
        return;
      }
      if (ownerPassword.trim().length < 8) {
        toast.error("Password must be at least 8 characters");
        return;
      }
    }

    createInstitute(
      {
        name,
        ...(isPrePaid && {
          ownerName: ownerName.trim(),
          ownerPassword,
        }),
      },
      {
        onSuccess: () => {
          toast.success("Institute Created 🎉");
          navigate("/dashboard");
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-black flex flex-col font-sans" id="onboarding-page">
      <nav className="relative z-10 flex items-center justify-between px-6 sm:px-12 pt-8 pb-4" id="onboarding-nav">
        <Link to="/">
          <LinclyLogo size={32} />
        </Link>
      </nav>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-[420px] animate-fade-in-up">
          {/* Step Progress Indicator */}
          <div className="flex items-center justify-between max-w-[340px] mx-auto mb-10 relative px-2">
            {/* Connecting Line */}
            <div className="absolute left-6 right-6 top-4 h-px bg-white/10 z-0" />
            
            {/* Step 1 */}
            <div className="flex flex-col items-center gap-2 relative z-10">
              <div className="w-8 h-8 rounded-full border border-emerald-500/35 bg-[#050505] flex items-center justify-center text-xs font-semibold text-emerald-400">
                <Check size={14} strokeWidth={3} />
              </div>
              <span className="text-[10px] font-medium tracking-wider uppercase text-white/40">Register</span>
            </div>

            {/* Step 2 */}
            <div className="flex flex-col items-center gap-2 relative z-10">
              <div className="w-8 h-8 rounded-full border border-emerald-500/35 bg-[#050505] flex items-center justify-center text-xs font-semibold text-emerald-400">
                <Check size={14} strokeWidth={3} />
              </div>
              <span className="text-[10px] font-medium tracking-wider uppercase text-white/40">Verify</span>
            </div>

            {/* Step 3 */}
            <div className="flex flex-col items-center gap-2 relative z-10">
              <div className="w-8 h-8 rounded-full border border-accent-400/50 bg-[#050505] flex items-center justify-center text-xs font-semibold text-accent-400 shadow-[0_0_12px_rgba(62,207,142,0.15)] animate-pulse">
                3
              </div>
              <span className="text-[10px] font-medium tracking-wider uppercase text-white">Setup</span>
            </div>
          </div>

          <div className="text-center mb-8">
            <h1 className="text-[28px] font-semibold text-white mb-2 tracking-tight">
              Welcome to Lincly
            </h1>
            <p className="text-white/35 text-sm font-light">
              Let's setup your Academy to get started.
            </p>
          </div>

          <form onSubmit={handleCreateInstitute} className="space-y-5">
            {errorMessage && (
              <div className="flex items-start gap-2.5 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                <AlertCircle size={15} className="text-red-400 mt-0.5 shrink-0" />
                <p className="text-red-400 text-sm font-medium">{errorMessage}</p>
              </div>
            )}

            {isPrePaid && (
              <>
                {/* Full Name */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/50 block">
                    Your Full Name
                  </label>
                  <div className="relative group">
                    <User size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" />
                    <input
                      type="text"
                      placeholder="e.g. John Doe"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      required
                      className="w-full pl-11 pr-4 py-3 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all duration-300"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-white/50 block">
                    Choose Account Password
                  </label>
                  <div className="relative group">
                    <Lock size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" />
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Minimum 8 characters"
                      value={ownerPassword}
                      onChange={(e) => setOwnerPassword(e.target.value)}
                      required
                      className="w-full pl-11 pr-12 py-3 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all duration-300"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20 hover:text-white transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {ownerPassword && (
                    <div className="space-y-1.5 mt-1.5">
                      <div className="flex gap-1 h-1">
                        {[1, 2, 3, 4].map((step) => {
                          let score = 0;
                          if (ownerPassword.length >= 8) score++;
                          if (/[A-Z]/.test(ownerPassword)) score++;
                          if (/[0-9]/.test(ownerPassword)) score++;
                          if (/[^A-Za-z0-9]/.test(ownerPassword)) score++;
                          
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
                            if (ownerPassword.length >= 8) score++;
                            if (/[A-Z]/.test(ownerPassword)) score++;
                            if (/[0-9]/.test(ownerPassword)) score++;
                            if (/[^A-Za-z0-9]/.test(ownerPassword)) score++;
                            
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
              </>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium text-white/50 block">
                Academy / Institute Name
              </label>
              <div className="relative group">
                <Building2 size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" />
                <input
                  type="text"
                  placeholder="e.g. Einstein Science Classes"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full pl-11 pr-4 py-3 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all duration-300"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-semibold text-sm bg-white text-black hover:bg-white/90 transition-all duration-300 active:scale-[0.98] cursor-pointer mt-4"
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <>
                  Create Academy
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
