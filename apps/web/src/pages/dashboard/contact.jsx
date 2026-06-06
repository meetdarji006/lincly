import React, { useState } from "react";
import { useAuthStore } from "@/stores/auth-store";
import { contactSupportAPI } from "@/api/payments";
import { Loader2, Mail, Phone, Send } from "lucide-react";
import { PageHeader } from "@lincly/ui-kit";

export default function ContactPage() {
  const user = useAuthStore((s) => s.user);

  const [supportMessage, setSupportMessage] = useState("");
  const [supportMobile, setSupportMobile] = useState("");
  const [sendingSupport, setSendingSupport] = useState(false);
  const [supportSuccess, setSupportSuccess] = useState(false);
  const [supportError, setSupportError] = useState("");

  const handleContactSupport = async (e) => {
    e.preventDefault();
    if (supportMessage.trim().length < 5) {
      setSupportError("Please enter a message of at least 5 characters.");
      return;
    }
    setSendingSupport(true);
    setSupportError("");
    setSupportSuccess(false);

    try {
      await contactSupportAPI({
        message: supportMessage,
        mobile: supportMobile,
      });
      setSupportSuccess(true);
      setSupportMessage("");
      setSupportMobile("");
    } catch (err) {
      setSupportError(err.response?.data?.error?.message || "Failed to send message. Please try again.");
    } finally {
      setSendingSupport(false);
    }
  };

  return (
    <div className="max-w-xl space-y-8 animate-fade-in">
      <PageHeader
        title="Support"
        description="Get in touch with our team for questions, subscription details, feedback, or assistance."
      />

      <div className="rounded-xl border border-white/5 bg-black-2 p-6 space-y-6 shadow-sm">
        <div>
          <h2 className="text-sm font-semibold text-white mb-0.5">Contact Details & Support Channels</h2>
          <p className="text-xs text-white/40">Have a billing question, downgrade request, or feature suggestion? Let us know!</p>
        </div>

        {/* Quick Contacts */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href="mailto:meet.lincly@gmail.com"
            className="flex items-center gap-3 p-3.5 rounded-lg border border-white/5 bg-white/[0.005] hover:bg-white/[0.02] text-white/70 hover:text-white transition-all group"
          >
            <Mail size={15} className="text-white/30 group-hover:text-accent-400 transition-colors" />
            <div>
              <p className="text-xs font-semibold text-white">Email Support</p>
              <p className="text-[10px] text-white/40 mt-0.5">meet.lincly@gmail.com</p>
            </div>
          </a>
          <a
            href="tel:+919724048872"
            className="flex items-center gap-3 p-3.5 rounded-lg border border-white/5 bg-white/[0.005] hover:bg-white/[0.02] text-white/70 hover:text-white transition-all group"
          >
            <Phone size={15} className="text-white/30 group-hover:text-accent-400 transition-colors" />
            <div>
              <p className="text-xs font-semibold text-white">Mobile Contact</p>
              <p className="text-[10px] text-white/40 mt-0.5">+91 97240 48872</p>
            </div>
          </a>
        </div>

        {/* Support Message Form */}
        <form onSubmit={handleContactSupport} className="space-y-4 pt-4 border-t border-white/5">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-white/30 uppercase tracking-widest pl-1">Your Message</label>
            <textarea
              rows={4}
              value={supportMessage}
              onChange={(e) => setSupportMessage(e.target.value)}
              placeholder="Tell us what you need help with..."
              className="w-full text-xs p-3 bg-white/[0.01] border border-white/5 rounded-lg text-white placeholder-white/20 focus:outline-none focus:border-accent-400 focus:bg-white/[0.02] resize-none transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-white/30 uppercase tracking-widest pl-1">Contact Number (Optional)</label>
              <input
                type="text"
                value={supportMobile}
                onChange={(e) => setSupportMobile(e.target.value)}
                placeholder="e.g. +91 99999 99999"
                className="w-full text-xs h-9 bg-white/[0.01] border border-white/5 rounded-lg px-3 text-white placeholder-white/20 focus:outline-none focus:border-accent-400 focus:bg-white/[0.02] transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={sendingSupport}
              className="h-9 rounded-lg text-xs font-bold bg-white text-black hover:bg-white/90 disabled:opacity-50 transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
            >
              {sendingSupport ? (
                <>
                  <Loader2 size={12} className="animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send size={12} />
                  Send Message
                </>
              )}
            </button>
          </div>

          {supportSuccess && (
            <p className="text-xs font-semibold text-emerald-400 pt-2 pl-1 animate-fade-in">
              Message sent successfully! Our support team will get in touch shortly.
            </p>
          )}
          {supportError && (
            <p className="text-xs font-semibold text-red-400 pt-2 pl-1 animate-fade-in">
              {supportError}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
