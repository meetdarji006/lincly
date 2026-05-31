import Navbar from "@/components/Navbar";
import { Link } from "react-router-dom";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#080808] text-white font-sans antialiased">
      <Navbar />

      <main className="max-w-4xl mx-auto pt-32 pb-24 px-6">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-2">
          Terms & Conditions
        </h1>
        <p className="text-xs text-white/40 mb-10">Last Updated: May 30, 2026</p>

        <div className="space-y-8 text-sm text-white/70 leading-relaxed font-light">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">1. Agreement to Terms</h2>
            <p>
              Welcome to **Lincly** (lincly.app). By accessing or using our website and services, you agree to comply with and be bound by these Terms & Conditions. If you do not agree, please do not use our services.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">2. Description of Service</h2>
            <p>
              Lincly is a cloud-based software-as-a-service (SaaS) platform designed for coaching institutes to manage batches, students, attendance, tests, assignments, and outstanding fee ledgers.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">3. User Accounts & Security</h2>
            <p>
              To access our service, you must register and maintain an active account. You are solely responsible for maintaining the confidentiality of your credentials and all activities occurring under your account. You must notify us immediately of any unauthorized use or security breach.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">4. Subscription Fees & Payments</h2>
            <p>
              Some of our services are billed on a subscription basis (monthly or yearly). All payments are processed securely through our payment gateway partner, **Razorpay**. By selecting a paid tier, you authorize us to charge your selected payment method for all applicable fees.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">5. Account Termination</h2>
            <p>
              We reserve the right to suspend or terminate your account at our sole discretion, without notice, if we believe you have breached these Terms & Conditions or engaged in fraudulent, abusive, or illegal behavior.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">6. Limitation of Liability</h2>
            <p>
              Lincly and its developers shall not be liable for any direct, indirect, incidental, or consequential damages resulting from the use or inability to use our services, including data loss, server downtime, or transactional errors.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">7. Governing Law</h2>
            <p>
              These Terms & Conditions are governed by and construed in accordance with the laws of India. Any disputes arising under these terms shall be subject to the exclusive jurisdiction of the courts of Gujarat, India.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">8. Contact Us</h2>
            <p>
              If you have any questions or queries regarding these Terms, please contact us at{" "}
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
