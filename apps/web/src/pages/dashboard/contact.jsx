import { useState } from "react";
import { useAuthStore } from "@/stores/auth-store";
import { contactSupportAPI } from "@/api/payments";
import { Loader2, Mail, Phone, Send } from "lucide-react";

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
    <div className="max-w-xl space-y-8">
      <div>
        <h1 className="text-xl font-semibold text-white mb-1">Contact Support</h1>
        <p className="text-sm text-white/40">Get in touch with our team for questions, feedback, or assistance.</p>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.01] p-5 space-y-6">
        <div>
          <h2 className="text-sm font-semibold text-white mb-1">Contact Details & Support Channels</h2>
          <p className="text-xs text-white/40">Have a billing question, downgrade request, or feature suggestion? Let us know!</p>
        </div>

        {/* Quick Contacts */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <a
            href="mailto:meet.lincly@gmail.com"
            className="flex items-center gap-2.5 p-3 rounded-lg border border-white/6 bg-white/[0.01] hover:bg-white/5 text-white/70 hover:text-white transition-colors"
          >
            <Mail size={14} className="text-white/40" />
            <div>
              <p className="font-semibold">Email Support</p>
              <p className="text-[10px] text-white/40 mt-0.5">meet.lincly@gmail.com</p>
            </div>
          </a>
          <a
            href="tel:+919724048872"
            className="flex items-center gap-2.5 p-3 rounded-lg border border-white/6 bg-white/[0.01] hover:bg-white/5 text-white/70 hover:text-white transition-colors"
          >
            <Phone size={14} className="text-white/40" />
            <div>
              <p className="font-semibold">Mobile Contact</p>
              <p className="text-[10px] text-white/40 mt-0.5">+91 97240 48872</p>
            </div>
          </a>
        </div>

        {/* Support Message Form */}
        <form onSubmit={handleContactSupport} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-medium text-white/30 uppercase tracking-wider">Your Message</label>
            <textarea
              rows={4}
              value={supportMessage}
              onChange={(e) => setSupportMessage(e.target.value)}
              placeholder="Tell us what you need help with..."
              className="w-full text-xs bg-[#0b0b0b] border border-white/10 rounded-lg p-2.5 text-white placeholder-white/30 focus:outline-none focus:border-white/20 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <div className="space-y-1.5">
              <label className="text-[10px] font-medium text-white/30 uppercase tracking-wider">Contact Number (Optional)</label>
              <input
                type="text"
                value={supportMobile}
                onChange={(e) => setSupportMobile(e.target.value)}
                placeholder="e.g. +91 99999 99999"
                className="w-full text-xs h-8 bg-[#0b0b0b] border border-white/10 rounded-lg px-2.5 text-white placeholder-white/30 focus:outline-none focus:border-white/20"
              />
            </div>

            <button
              type="submit"
              disabled={sendingSupport}
              className="h-8 rounded-lg text-xs font-semibold bg-white text-black hover:bg-white/90 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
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
            <p className="text-[11px] font-medium text-emerald-400">
              Message sent successfully! Our support team will get in touch shortly.
            </p>
          )}
          {supportError && (
            <p className="text-[11px] font-medium text-rose-400">
              {supportError}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
