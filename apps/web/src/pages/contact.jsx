import Navbar from "@/components/Navbar";
import { Link } from "react-router-dom";
import { Mail, Phone, Clock } from "lucide-react";

export default function PublicContactPage() {
  return (
    <div className="min-h-screen bg-[#080808] text-white font-sans antialiased">
      <Navbar />

      <main className="max-w-4xl mx-auto pt-32 pb-24 px-6 text-center">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-2">
          Contact Us
        </h1>
        <p className="text-sm text-white/40 mb-12">
          Have a billing issue, technical question, or partnership inquiry? Reach out to us.
        </p>

        <div className="max-w-xl mx-auto space-y-4 text-left">
          {/* Contact Methods */}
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

        <div className="mt-12 pt-8 border-t border-white/10">
          <Link to="/" className="text-xs text-white/40 hover:text-white transition-colors">
            ← Return to Landing Page
          </Link>
        </div>
      </main>
    </div>
  );
}
