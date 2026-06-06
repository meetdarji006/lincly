import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "@/stores/auth-store";
import { getSubscriptionAPI, createOrderAPI, verifyPaymentAPI } from "@/api/payments";
import { loadRazorpayScript } from "@/lib/razorpay";
import { Check, Loader2, ArrowUpRight, AlertCircle } from "lucide-react";
import { PageHeader, Skeleton } from "@lincly/ui-kit";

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
      getSubscriptionAPI()
        .then(updateSub)
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [subscription, updateSub]);

  if (loading) {
    return (
      <div className="max-w-xl space-y-8 animate-fade-in">
        <PageHeader title="Billing" description="Manage your plan and subscription." />
        <Skeleton.Card height={240} />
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
          theme:       { color: "#3ecf8e" },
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
    <div className="max-w-xl space-y-8 animate-fade-in">
      <PageHeader title="Billing" description="Manage your plan and subscription." />

      {/* Current plan card */}
      <div className="bg-black-2 rounded-xl border border-white/5 divide-y divide-white/5 overflow-hidden shadow-sm">
        {/* Plan header */}
        <div className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-sm font-bold text-white uppercase tracking-wider">{plan?.displayName || "Free"} plan</span>
              <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-widest border ${
                isActive ? "bg-accent-400/5 text-accent-400 border-accent-400/10" : "bg-red-500/5 text-red-400 border-red-500/10"
              }`}>
                {isActive ? "Active" : subscription?.status || "Unknown"}
              </span>
            </div>
            <p className="text-3xl font-semibold text-white tracking-tight">
              {isFree ? "Free" : `₹${((plan?.priceInPaise || 0) / 100).toLocaleString("en-IN")}`}
              {!isFree && <span className="text-sm font-normal text-white/40 ml-1">/month</span>}
            </p>
            {periodEnd && (
              <p className={`text-xs mt-2 font-medium ${daysLeft <= 5 ? "text-red-400" : "text-white/40"}`}>
                Renews {periodEnd.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                {daysLeft !== null && daysLeft <= 7 && ` (${daysLeft}d left)`}
              </p>
            )}
            {isFree && <p className="text-xs text-white/40 mt-2 font-medium">No expiry</p>}
          </div>

          <div className="flex sm:flex-col gap-2 shrink-0 sm:w-36">
            {!isFree && (
              <button
                onClick={handleRenew}
                disabled={paying}
                className="w-full flex items-center justify-center gap-1.5 text-xs font-bold h-9 px-3 rounded-lg bg-white text-black hover:bg-white/90 active:scale-[0.98] disabled:opacity-50 transition-all cursor-pointer shadow-sm"
              >
                {paying ? (
                  <>
                    <Loader2 size={12} className="animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    Renew Plan
                    <ArrowUpRight size={12} />
                  </>
                )}
              </button>
            )}
            <Link
              to="/pricing"
              id="billing-change-plan"
              className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold h-9 px-3 rounded-lg border border-white/5 bg-white/[0.02] text-white hover:bg-white/5 transition-colors text-center"
            >
              {isFree ? "Upgrade" : "Change Plan"}
              <ArrowUpRight size={12} />
            </Link>
          </div>
        </div>

        {errorMsg && (
          <div className="px-6 py-3.5 bg-red-500/10 border-b border-red-500/20 text-xs font-bold text-red-400 flex items-center gap-2">
            <AlertCircle size={14} className="shrink-0" />
            {errorMsg}
          </div>
        )}

        {/* Limits */}
        <div className="p-6">
          <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-3">Plan Limits</p>
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Students Limit", value: limitLabel(plan?.maxStudents ?? 30) },
              { label: "Teachers Limit", value: limitLabel(plan?.maxTeachers ?? 1) },
              { label: "Batches Limit",  value: limitLabel(plan?.maxBatches  ?? 2) },
            ].map((item) => (
              <div key={item.label} className="space-y-0.5">
                <p className="text-xl font-bold text-white tracking-tight">{item.value}</p>
                <p className="text-xs text-white/40 font-medium">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Features */}
        {plan?.features?.length > 0 && (
          <div className="p-6">
            <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-3">Features Included</p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
              {plan.features.map((f, i) => (
                <li key={i} className="flex items-center gap-2 text-xs text-white/60 font-medium">
                  <Check size={12} className="text-accent-400 shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Payment reference */}
        {subscription?.razorpayPaymentId && (
          <div className="p-6 bg-white/[0.005]">
            <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-1.5">Last Payment Reference</p>
            <p className="text-xs text-white/40 font-mono font-medium">{subscription.razorpayPaymentId}</p>
          </div>
        )}
      </div>

      {/* Upgrade nudge for free plan */}
      {isFree && (
        <div className="bg-black-2 rounded-xl border border-white/5 p-6 space-y-4">
          <div>
            <p className="text-sm font-bold text-white mb-1">Need more capacity?</p>
            <p className="text-xs text-white/40 leading-relaxed font-medium">
              The Free plan supports up to 30 students, 1 teacher, and 2 batches.
              Upgrade to add more and unlock premium test analytics, materials vault and custom domain integrations.
            </p>
          </div>
          <Link
            to="/pricing"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-accent-400 hover:text-accent-300 transition-colors"
          >
            View pricing plans <ArrowUpRight size={12} />
          </Link>
        </div>
      )}
    </div>
  );
}
