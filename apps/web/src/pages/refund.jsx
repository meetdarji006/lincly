import Navbar from "@/components/Navbar";
import { Link } from "react-router-dom";

export default function RefundPage() {
  return (
    <div className="min-h-screen bg-[#080808] text-white font-sans antialiased">
      <Navbar />

      <main className="max-w-4xl mx-auto pt-32 pb-24 px-6">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-2">
          Refund & Cancellation Policy
        </h1>
        <p className="text-xs text-white/40 mb-10">Last Updated: May 30, 2026</p>

        <div className="space-y-8 text-sm text-white/70 leading-relaxed font-light">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">1. Subscription Cancellations</h2>
            <p>
              You can cancel your paid Linkly subscription at any time. To cancel, navigate to your **Billing Dashboard** and click **Cancel Subscription** (or contact us at `meet.lincly@gmail.com`).
            </p>
            <p>
              Upon cancellation, your premium plan features will remain active until the end of your current pre-paid billing cycle (monthly or yearly), after which your account will automatically downgrade to our Free plan.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">2. Refund Eligibility</h2>
            <p>
              Since Lincly offers a fully featured **Free plan** (up to 30 students, 2 batches, and 1 teacher) that allows you to thoroughly test our software before purchasing a paid tier, we generally **do not offer refunds** for monthly subscription payments once charged.
            </p>
            <p>
              However, for yearly subscriptions, if you change your mind within **48 hours** of purchase, you are eligible for a full refund, subject to a nominal transaction gateway processing fee deduction.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">3. Exceptional Circumstances</h2>
            <p>
              We want you to be completely satisfied. Refund requests under exceptional circumstances (e.g., technical failure of our billing servers resulting in double charges, or system downtime exceeding 24 hours) are evaluated on a case-by-case basis. Please submit these requests to our billing support desk within 7 days of the charge.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">4. Refund Processing Time</h2>
            <p>
              Once a refund request is approved by our billing team, the transaction will be initiated through our payment gateway partner (**Razorpay**).
            </p>
            <p>
              The refund amount will be credited back to your original payment source (credit card, debit card, UPI, or net banking wallet) within **5 to 7 working days** (subject to standard bank processing times).
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">5. Contact Support</h2>
            <p>
              For all cancellation, billing dispute, or refund inquiries, please email us directly at{" "}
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
