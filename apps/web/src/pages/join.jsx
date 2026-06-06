import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useInstituteByInviteQuery, useJoinInstituteMutation } from "@/hooks/useInstitutes";
import CustomSelect from "@/components/ui/CustomSelect";
import { LinclyLogo, AuthSideBanner } from "@lincly/ui-kit";
import { Loader2, ArrowRight, User, Mail, Lock, Phone, CheckCircle2 } from "lucide-react";

export default function JoinPage() {
  const { code } = useParams();
  const { data, isLoading, error } = useInstituteByInviteQuery(code);
  const { mutate: joinInstitute, isPending: isJoining } = useJoinInstituteMutation();
  
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    parentName: "",
    parentPhone: "",
    standard: "",
    batchId: ""
  });
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.batchId) {
      setErrorMsg("Please select a batch.");
      return;
    }
    setErrorMsg(null);
    joinInstitute(
      { code, payload: formData },
      {
        onSuccess: () => setSuccess(true),
        onError: (err) => setErrorMsg(err.response?.data?.error?.message || "Failed to submit join request"),
      }
    );
  };

  if (isLoading) {
    return <div className="min-h-screen bg-black flex items-center justify-center"><Loader2 className="animate-spin text-white/50" /></div>;
  }

  const parsedInstitute = data?.institute || data?.data?.institute;

  if (error || !parsedInstitute) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center flex-col gap-4 text-white">
        <h1 className="text-2xl font-semibold">Invalid Invite Link</h1>
        <p className="text-white/50">This invite link has expired or doesn't exist.</p>
        <Link to="/" className="text-blue-400 hover:underline">Go Home</Link>
      </div>
    );
  }

  const institute = parsedInstitute;

  if (success) {
    return (
      <div className="min-h-screen bg-black flex w-full font-sans">
        <div className="w-full lg:w-[40%] flex flex-col relative z-10 border-r border-white/5 bg-black">
          <nav className="relative z-10 flex items-center justify-between px-6 sm:px-12 pt-8 pb-4">
            <Link to="/"><LinclyLogo size={32} /></Link>
          </nav>
          <main className="flex-1 flex items-center justify-center px-6 sm:px-12 pt-4 pb-10">
            <div className="w-full max-w-[420px] animate-fade-in-up flex flex-col items-center text-center">
              <CheckCircle2 size={48} className="text-green-500 mb-6" />
              <h1 className="text-[28px] font-semibold text-white mb-3">Request Sent!</h1>
              <p className="text-white/50 text-[15px] font-light leading-relaxed">
                Your request to join <strong>{institute.name}</strong> has been successfully submitted. You will be able to log in once your teacher approves your account.
              </p>
              <Link to="/login" className="mt-8 w-full flex items-center justify-center gap-2 py-3 rounded-lg font-medium text-sm border border-white/10 bg-white/[0.02] text-white/70 hover:text-white hover:bg-white/5 transition-all">
                Go to Login
              </Link>
            </div>
          </main>
        </div>
        <AuthSideBanner variant="classroom" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black flex w-full font-sans">
      <div className="w-full lg:w-[40%] flex flex-col relative z-10 border-r border-white/5 bg-black h-screen overflow-y-auto custom-scrollbar">
        <nav className="relative z-10 flex items-center justify-between px-6 sm:px-12 pt-8 pb-4">
          <Link to="/"><LinclyLogo size={32} /></Link>
        </nav>

        <main className="flex-1 flex items-center justify-center px-6 sm:px-12 pt-4 pb-10">
          <div className="w-full max-w-[420px] animate-fade-in-up">
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-4">
                {institute.logoUrl && <img src={institute.logoUrl} alt="Logo" className="w-8 h-8 rounded-md" />}
                <p className="text-[11px] font-semibold tracking-wider text-white/50 uppercase">{institute.name}</p>
              </div>
              <h1 className="text-[32px] font-semibold text-white leading-tight tracking-tight mb-2">
                Join as Student
              </h1>
              <p className="text-white/35 text-[15px] font-light">
                Fill in your details to request access to the portal.
              </p>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit}>
              {errorMsg && (
                <div className="p-3 bg-white/5 border border-red-500/20 rounded-lg">
                  <p className="text-red-400 text-sm font-medium">{errorMsg}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-white/50">Full Name</label>
                  <input required name="name" value={formData.name} onChange={handleChange} className="w-full px-3 py-2.5 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white outline-none focus:border-white/20 transition-all" placeholder="John Doe" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-white/50">Batch <span className="text-red-500">*</span></label>
                  <CustomSelect
                    name="batchId"
                    value={formData.batchId}
                    onChange={(val) => setFormData({ ...formData, batchId: val })}
                    options={(institute.batches || []).map(b => ({ label: b.name, value: b.id }))}
                    placeholder="Select a batch..."
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/50">Email Address</label>
                <input required type="email" name="email" value={formData.email} onChange={handleChange} className="w-full px-3 py-2.5 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white outline-none focus:border-white/20 transition-all" placeholder="you@example.com" />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/50">Create Password</label>
                <input required type="password" name="password" value={formData.password} onChange={handleChange} className="w-full px-3 py-2.5 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white outline-none focus:border-white/20 transition-all" placeholder="••••••••" minLength={8} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-white/50">Your Phone</label>
                  <input required name="phone" value={formData.phone} onChange={handleChange} className="w-full px-3 py-2.5 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white outline-none focus:border-white/20 transition-all" placeholder="1234567890" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-white/50">Parent Phone</label>
                  <input name="parentPhone" value={formData.parentPhone} onChange={handleChange} className="w-full px-3 py-2.5 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white outline-none focus:border-white/20 transition-all" placeholder="1234567890" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/50">Parent Name</label>
                <input name="parentName" value={formData.parentName} onChange={handleChange} className="w-full px-3 py-2.5 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white outline-none focus:border-white/20 transition-all" placeholder="Jane Doe" />
              </div>

              {/* Fix #14: Standard/Grade field so it doesn't default to "N/A" in the DB */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/50">Standard / Grade</label>
                <input name="standard" value={formData.standard} onChange={handleChange} className="w-full px-3 py-2.5 bg-white/[0.02] border border-white/8 rounded-lg text-sm text-white outline-none focus:border-white/20 transition-all" placeholder="e.g. 10th Science" />
              </div>

              <button
                type="submit"
                disabled={isJoining}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-semibold text-sm bg-white text-black hover:bg-white/90 transition-all mt-4"
              >
                {isJoining ? <Loader2 size={16} className="animate-spin" /> : "Request to Join"}
              </button>
            </form>
          </div>
        </main>
      </div>

      <AuthSideBanner variant="classroom" />
    </div>
  );
}
