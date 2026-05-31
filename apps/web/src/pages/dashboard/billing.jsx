import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "@/stores/auth-store";
import { getSubscriptionAPI, createOrderAPI, verifyPaymentAPI } from "@/api/payments";
import { loadRazorpayScript } from "@/lib/razorpay";
import { Check, Loader2, ArrowUpRight } from "lucide-react";

function limitLabel(n) {
  return n === -1 ? "Unlimited" : n;
}

export default function BillingPage() {
  const subscription   = useAuthStore((s) => s.subscription);
  const updateSub      = useAuthStore((s) => s.updateSubscription);
  const user           = useAuthStore((s) => s.user);
  const [loading, setLoading] = useState(!subscription);
  const [paying, setPaying] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!subscription) {
      getSubscriptionAPI().then(updateSub).catch(() => {}).finally(() => setLoading(false));
    }
  }, [subscription, updateSub]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-white/40 text-sm py-12">
        <Loader2 size={15} className="animate-spin" /> Loading…
      </div>
    );
  }

  const plan      = subscription?.plan;
  const isFree    = !plan || plan.name === "free";
  const isActive  = subscription?.status === "active";
  const periodEnd = subscription?.currentPeriodEnd ? new Date(subscription.currentPeriodEnd) : null;
  const daysLeft  = periodEnd ? Math.max(0, Math.ceil((periodEnd - Date.now()) / 86400000)) : null;

  const handleRenew = async () => {
    if (!plan || isFree) return;
    setPaying(true);
    setErrorMsg("");

    try {
      const order = await createOrderAPI(plan.id, subscription?.billingInterval || "monthly");
      const Razorpay = await loadRazorpayScript();

      await new Promise((resolve, reject) => {
        const rzp = new Razorpay({
          key:         order.keyId,
          amount:      order.amount,
          currency:    order.currency,
          name:        "Lincly",
          description: `Renew ${order.planName} Plan`,
          order_id:    order.orderId,
          prefill:     { name: user?.name || "", email: user?.email || "" },
          theme:       { color: "#18181b" },
          modal:       { ondismiss: () => reject(new Error("cancelled")) },
          handler: async (res) => {
            try {
              await verifyPaymentAPI({
                razorpay_order_id:   res.razorpay_order_id,
                razorpay_payment_id: res.razorpay_payment_id,
                razorpay_signature:  res.razorpay_signature,
              });
              const updated = await getSubscriptionAPI();
              updateSub(updated);
              resolve();
            } catch (e) { reject(e); }
          },
        });
        rzp.on("payment.failed", (r) => reject(new Error(r.error?.description || "Payment failed")));
        rzp.open();
      });

    } catch (e) {
      if (e.message !== "cancelled") {
        setErrorMsg(e.response?.data?.error?.message || e.message || "Payment failed. Please try again.");
      }
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="max-w-xl space-y-8">
      <div>
        <h1 className="text-xl font-semibold text-white mb-1">Billing</h1>
        <p className="text-sm text-white/40">Manage your plan and subscription.</p>
      </div>

      {/* Current plan card */}
      <div className="rounded-xl border border-white/10 divide-y divide-white/8">
        {/* Plan header */}
        <div className="p-5 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-medium text-white">{plan?.displayName || "Free"} plan</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                isActive ? "bg-white/10 text-white/50" : "bg-red-500/10 text-red-400"
              }`}>
                {isActive ? "Active" : subscription?.status || "Unknown"}
              </span>
            </div>
            <p className="text-2xl font-semibold text-white">
              {isFree ? "Free" : `₹${((plan?.priceInPaise || 0) / 100).toLocaleString("en-IN")}`}
              {!isFree && <span className="text-sm font-normal text-white/40 ml-1">/month</span>}
            </p>
            {periodEnd && (
              <p className={`text-xs mt-1.5 ${daysLeft <= 5 ? "text-red-400" : "text-white/40"}`}>
                Renews {periodEnd.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                {daysLeft !== null && daysLeft <= 7 && ` (${daysLeft}d left)`}
              </p>
            )}
            {isFree && <p className="text-xs text-white/40 mt-1.5">No expiry</p>}
          </div>

          <div className="flex flex-col sm:flex-row gap-2 shrink-0">
            {!isFree && (
              <button
                onClick={handleRenew}
                disabled={paying}
                className="flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-white text-black hover:bg-white/90 disabled:opacity-50 transition-colors"
              >
                {paying ? (
                  <>
                    <Loader2 size={12} className="animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    Renew plan
                    <ArrowUpRight size={12} />
                  </>
                )}
              </button>
            )}
            <Link
              to="/pricing"
              id="billing-change-plan"
              className="flex items-center justify-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg border border-white/10 bg-white/[0.02] text-white hover:bg-white/5 transition-colors"
            >
              {isFree ? "Upgrade" : "Change plan"}
              <ArrowUpRight size={12} />
            </Link>
          </div>
        </div>

        {errorMsg && (
          <div className="px-5 py-3 bg-rose-500/10 border-b border-rose-500/20 text-xs font-medium text-rose-400">
            {errorMsg}
          </div>
        )}

        {/* Limits */}
        <div className="px-5 py-4">
          <p className="text-[11px] font-medium text-white/30 uppercase tracking-wider mb-3">Plan limits</p>
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Students", value: limitLabel(plan?.maxStudents ?? 30) },
              { label: "Teachers", value: limitLabel(plan?.maxTeachers ?? 1) },
              { label: "Batches",  value: limitLabel(plan?.maxBatches  ?? 2) },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-lg font-semibold text-white">{item.value}</p>
                <p className="text-xs text-white/40 mt-0.5">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Features */}
        {plan?.features?.length > 0 && (
          <div className="px-5 py-4">
            <p className="text-[11px] font-medium text-white/30 uppercase tracking-wider mb-3">Included</p>
            <ul className="space-y-2">
              {plan.features.map((f, i) => (
                <li key={i} className="flex items-center gap-2 text-sm text-white/60">
                  <Check size={12} className="text-white/30 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Payment reference */}
        {subscription?.razorpayPaymentId && (
          <div className="px-5 py-4">
            <p className="text-[11px] font-medium text-white/30 uppercase tracking-wider mb-2">Last payment</p>
            <p className="text-xs text-white/40 font-mono">{subscription.razorpayPaymentId}</p>
          </div>
        )}
      </div>

      {/* Upgrade nudge for free plan */}
      {isFree && (
        <div className="rounded-xl border border-white/8 p-5">
          <p className="text-sm font-medium text-white mb-1">Need more capacity?</p>
          <p className="text-xs text-white/40 mb-4">
            The Free plan supports up to 30 students, 1 teacher, and 2 batches.
            Upgrade to add more and unlock additional features.
          </p>
          <Link
            to="/pricing"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white transition-colors"
          >
            View plans <ArrowUpRight size={12} />
          </Link>
        </div>
      )}
    </div>
  );
}
