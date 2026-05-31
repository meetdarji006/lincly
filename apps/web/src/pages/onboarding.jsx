import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Building2, ArrowRight, Loader2, User, Lock, Eye, EyeOff } from "lucide-react";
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
    <div className="min-h-screen bg-black flex flex-col" id="onboarding-page">
      <nav className="relative z-10 flex items-center justify-between px-6 sm:px-12 pt-8 pb-4" id="onboarding-nav">
        <Link to="/">
          <LinclyLogo size={32} />
        </Link>
      </nav>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-[420px] animate-fade-in-up">
          <div className="text-center mb-8">
          <h1 className="text-[28px] font-semibold text-white mb-2 tracking-tight">
            Welcome to Lincly
          </h1>
          <p className="text-white/35 text-sm font-light">
            Let's setup your Academy to get started.
          </p>
        </div>

        <form onSubmit={handleCreateInstitute} className="space-y-5">
          {errorMessage && <p className="text-white/50 text-sm text-center">{errorMessage}</p>}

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
            className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-semibold text-sm bg-white text-black hover:bg-white/90 transition-all duration-300 active:scale-[0.98]"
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
