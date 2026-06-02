import { useState } from "react";
import Navbar from "@/components/Navbar";
import { Link } from "react-router-dom";
import { Mail, Phone, Clock, Send, Loader2 } from "lucide-react";
import { apiClient } from "@/lib/axios";
import { useMutation } from "@tanstack/react-query";

export default function PublicContactPage() {
  const [formData, setFormData] = useState({ name: "", email: "", mobile: "", message: "" });
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const contactMutation = useMutation({
    mutationFn: (data) => apiClient.post("/contact", data).then((res) => res.data),
    onSuccess: () => {
      setSuccessMsg("Thanks for reaching out! We will get back to you shortly.");
      setFormData({ name: "", email: "", mobile: "", message: "" });
      setTimeout(() => setSuccessMsg(""), 5000);
    },
    onError: (err) => {
      setErrorMsg(err.response?.data?.error?.message || "Something went wrong. Please try again.");
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg("");
    contactMutation.mutate(formData);
  };

  return (
    <div className="min-h-screen bg-[#080808] text-white font-sans antialiased">
      <Navbar />

      <main className="max-w-5xl mx-auto pt-32 pb-24 px-6">
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-2">
            Contact Us
          </h1>
          <p className="text-sm text-white/40">
            Have a billing issue, technical question, or partnership inquiry? Reach out to us.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Left Column: Contact Methods */}
          <div className="space-y-4">
            <div className="p-5 rounded-2xl border border-white/8 bg-white/[0.02]">
              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                  <Mail size={18} className="text-white/60" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Email Support</h3>
                  <p className="text-xs text-white/40 mt-1">For general help, cancellations, or support tickets.</p>
                  <a
                    href="mailto:meet.lincly@gmail.com"
                    className="inline-block text-xs font-medium text-white underline mt-2 hover:text-white/85"
                  >
                    meet.lincly@gmail.com
                  </a>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl border border-white/8 bg-white/[0.02]">
              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                  <Phone size={18} className="text-white/60" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Direct Phone</h3>
                  <p className="text-xs text-white/40 mt-1">Speak directly with our client success team.</p>
                  <a
                    href="tel:+919724048872"
                    className="inline-block text-xs font-semibold text-white mt-2 hover:text-white/85"
                  >
                    +91 97240 48872
                  </a>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl border border-white/8 bg-white/[0.02]">
              <div className="flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                  <Clock size={18} className="text-white/60" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Operational Hours</h3>
                  <p className="text-xs text-white/40 mt-1">Our support desk is active during these hours:</p>
                  <p className="text-xs text-white/60 font-medium mt-2">Monday – Saturday: 10:00 AM – 7:00 PM (IST)</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Contact Form */}
          <div className="p-6 sm:p-8 rounded-2xl border border-white/8 bg-white/[0.02]">
            <h3 className="text-lg font-semibold text-white mb-6">Send us a message</h3>

            {errorMsg && (
              <div className="mb-4 p-4 rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-400 text-sm font-medium text-center animate-fade-in-up">
                {errorMsg}
              </div>
            )}

            {successMsg ? (
              <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 text-sm font-medium text-center animate-fade-in-up">
                {successMsg}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="name" className="block text-xs font-medium text-white/50 mb-1.5">
                    Your Name
                  </label>
                  <input
                    id="name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white/[0.02] border border-white/8 rounded-xl text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all"
                    placeholder="John Doe"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="email" className="block text-xs font-medium text-white/50 mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-4 py-2.5 bg-white/[0.02] border border-white/8 rounded-xl text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all"
                      placeholder="john@example.com"
                    />
                  </div>

                  <div>
                    <label htmlFor="mobile" className="block text-xs font-medium text-white/50 mb-1.5">
                      Mobile Number
                    </label>
                    <input
                      id="mobile"
                      type="tel"
                      value={formData.mobile}
                      onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                      className="w-full px-4 py-2.5 bg-white/[0.02] border border-white/8 rounded-xl text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all"
                      placeholder="+91 98765 43210"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="message" className="block text-xs font-medium text-white/50 mb-1.5">
                    Message
                  </label>
                  <textarea
                    id="message"
                    required
                    rows={4}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white/[0.02] border border-white/8 rounded-xl text-sm text-white placeholder:text-white/20 outline-none focus:border-white/20 transition-all resize-none"
                    placeholder="How can we help you?"
                  />
                </div>

                <button
                  type="submit"
                  disabled={contactMutation.isPending}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm bg-white text-black hover:bg-white/90 transition-all disabled:opacity-70 disabled:cursor-not-allowed mt-2"
                >
                  {contactMutation.isPending ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <>
                      Send Message
                      <Send size={14} />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="mt-16 pt-8 border-t border-white/10 text-center">
          <Link to="/" className="inline-block text-xs text-white/40 hover:text-white transition-colors">
            ← Return to Landing Page
          </Link>
        </div>
      </main>
    </div>
  );
}
