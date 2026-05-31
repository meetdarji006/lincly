import Navbar from "@/components/Navbar";
import { Link } from "react-router-dom";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#080808] text-white font-sans antialiased">
      <Navbar />

      <main className="max-w-4xl mx-auto pt-32 pb-24 px-6">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-2">
          Privacy Policy
        </h1>
        <p className="text-xs text-white/40 mb-10">Last Updated: May 30, 2026</p>

        <div className="space-y-8 text-sm text-white/70 leading-relaxed font-light">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">1. Information We Collect</h2>
            <p>
              We collect information to provide, maintain, and improve our services. This includes:
            </p>
            <ul className="list-disc pl-5 space-y-2 mt-2">
              <li><strong>Account Info:</strong> Your name, email, phone number, and password hashes.</li>
              <li><strong>Coaching Center Data:</strong> Class names, batch schedules, attendance records, test marks, and student details you add to the system.</li>
              <li><strong>Billing & Payment Info:</strong> Order details, billing addresses, and payment IDs (we do not store actual card numbers; all payments are processed by Razorpay).</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">2. How We Use Information</h2>
            <p>
              We use the collected information for the following purposes:
            </p>
            <ul className="list-disc pl-5 space-y-2 mt-2">
              <li>To provide and operate Lincly’s features (attendance, test tracking, fee ledgers).</li>
              <li>To handle support and communicate with you about your account or subscriptions.</li>
              <li>To monitor application metrics and resolve technical bugs.</li>
              <li>To process subscription payments securely via Razorpay.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">3. Information Sharing & Disclosure</h2>
            <p>
              We value your privacy. We do not sell, rent, or trade your personal information or coaching data with third parties. We only share information with trusted third-party service providers (like payment processors and cloud hosting platforms) necessary to perform services on our behalf.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">4. Data Security</h2>
            <p>
              We employ robust administrative, physical, and electronic security measures to safeguard your data from unauthorized access, modification, or disclosure. All sensitive data (including JWTs and payments details) is encrypted in transit using SSL/TLS.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">5. Cookies & Tracking Technologies</h2>
            <p>
              We use functional cookies to manage authenticated sessions and save user preferences. You can disable cookies in your browser settings, but please note that some dashboard features may not function correctly as a result.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">6. Changes to This Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. When we make changes, we will update the "Last Updated" date at the top of this page. Your continued use of Lincly after updates indicates your acceptance of the revised policy.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">7. Contact Information</h2>
            <p>
              If you have any questions, concerns, or requests regarding this Privacy Policy, you can reach our support team at{" "}
              <a href="mailto:meet.lincly@gmail.com" className="text-white underline hover:text-white/80">
                meet.lincly@gmail.com
              </a>
              .
            </p>
          </section>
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
