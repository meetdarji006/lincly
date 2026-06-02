import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Loader2, Sparkles } from "lucide-react";
import { getPlansAPI, createOrderAPI, verifyPaymentAPI, getSubscriptionAPI, createPublicOrderAPI, verifyPublicPaymentAPI } from "@/api/payments";
import { useAuthStore } from "@/stores/auth-store";
import Navbar from "@/components/Navbar";
import { loadRazorpayScript } from "@/lib/razorpay";

const PLAN_ORDER = ["free", "base", "starter", "pro", "max"];

const TAGLINES = {
  free: "Core administration tools",
  base: "Perfect for independent tutors",
  starter: "For growing multi-subject centers",
  pro: "Ultimate power for full academies",
  max: "Maximum scale for enterprise nets",
};

function formatPrice(paise, billingCycle) {
  if (paise === 0) return { main: "Free", sub: "" };
  let monthlyPrice = paise / 100;
  if (billingCycle === "yearly") {
    monthlyPrice = Math.round(monthlyPrice * 0.8); // 20% discount
    return {
      main: `₹${monthlyPrice.toLocaleString("en-IN")}`,
      sub: "/mo",
      periodLabel: "billed yearly"
    };
  }
  return {
    main: `₹${monthlyPrice.toLocaleString("en-IN")}`,
    sub: "/mo",
    periodLabel: ""
  };
}

function limitLabel(n) {
  return n === -1 ? "∞" : n;
}

export default function PricingPage() {
  const navigate     = useNavigate();
  const user         = useAuthStore((s) => s.user);
  const subscription = useAuthStore((s) => s.subscription);
  const updateSub    = useAuthStore((s) => s.updateSubscription);
  const isAuth       = useAuthStore((s) => s.isAuthenticated);
  const loginLocal   = useAuthStore((s) => s.login);

  const [plans,        setPlans]        = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [paying,       setPaying]       = useState(null); // plan id being processed
  const [errorMsg,     setErrorMsg]     = useState("");
  const [billingCycle, setBillingCycle] = useState("monthly"); // "monthly" or "yearly"

  // Guest checkout states
  const [selectedPlanForGuest, setSelectedPlanForGuest] = useState(null);
  const [guestEmail, setGuestEmail] = useState("");
  const [emailError, setEmailError] = useState("");

  const currentPlan = subscription?.plan?.name || "free";

  useEffect(() => {
    getPlansAPI()
      .then(setPlans)
      .catch(() => setErrorMsg("Could not load plans."))
      .finally(() => setLoading(false));

    if (isAuth && user?.role === "owner") {
      getSubscriptionAPI().then(updateSub).catch(() => {});
    }
  }, []);

  async function handleGuestCheckout(e) {
    e.preventDefault();
    if (!guestEmail || !guestEmail.includes("@")) {
      setEmailError("Please enter a valid email address.");
      return;
    }
    setPaying(selectedPlanForGuest.id);
    setEmailError("");

    try {
      const order = await createPublicOrderAPI(selectedPlanForGuest.id, guestEmail, billingCycle);
      const Razorpay = await loadRazorpayScript();

      await new Promise((resolve, reject) => {
        const rzp = new Razorpay({
          key:         order.keyId,
          amount:      order.amount,
          currency:    order.currency,
          name:        "Lincly",
          description: `${order.planName} Plan`,
          order_id:    order.orderId,
          prefill:     { email: guestEmail },
          theme:       { color: "#18181b" },
          modal:       { ondismiss: () => reject(new Error("cancelled")) },
          handler: async (res) => {
            try {
              const verifyResult = await verifyPublicPaymentAPI({
                razorpay_order_id:   res.razorpay_order_id,
                razorpay_payment_id: res.razorpay_payment_id,
                razorpay_signature:  res.razorpay_signature,
              });
              loginLocal(verifyResult.user);
              resolve();
            } catch (err) { reject(err); }
          },
        });
        rzp.on("payment.failed", (r) => reject(new Error(r.error?.description || "Payment failed")));
        rzp.open();
      });

      setSelectedPlanForGuest(null);
      navigate("/onboarding");
    } catch (err) {
      if (err.message !== "cancelled") {
        setEmailError(err.response?.data?.error?.message || err.message || "Payment failed. Please try again.");
      }
    } finally {
      setPaying(null);
    }
  }

  async function handleClick(plan) {
    if (plan.name === "free" || plan.name === currentPlan) return;

    if (!isAuth) {
      setSelectedPlanForGuest(plan);
      setGuestEmail("");
      setEmailError("");
      return;
    }

    setPaying(plan.id);
    setErrorMsg("");

    try {
      const order = await createOrderAPI(plan.id, billingCycle);
      const Razorpay = await loadRazorpayScript();

      await new Promise((resolve, reject) => {
        const rzp = new Razorpay({
          key:         order.keyId,
          amount:      order.amount,
          currency:    order.currency,
          name:        "Lincly",
          description: `${order.planName} Plan`,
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

      navigate("/dashboard");
    } catch (e) {
      if (e.message !== "cancelled") {
        setErrorMsg(e.response?.data?.error?.message || e.message || "Payment failed. Please try again.");
      }
    } finally {
      setPaying(null);
    }
  }

  function btnLabel(plan) {
    if (!isAuth) return plan.name === "free" ? "Get started" : "Subscribe";
    if (plan.name === currentPlan) return "Current plan";
    const iIdx = PLAN_ORDER.indexOf(currentPlan);
    const pIdx = PLAN_ORDER.indexOf(plan.name);
    return pIdx > iIdx ? "Upgrade" : "Downgrade";
  }

  const isPro = (p) => p.name === "pro";
  const isCurrent = (p) => p.name === currentPlan;

  return (
    <div className="min-h-screen bg-[#080808] text-white font-sans antialiased relative overflow-hidden">
      {/* Shared Navbar */}
      <Navbar forceSolid={true} />

      {/* Ambient Top Spotlights */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-white/[0.01] blur-[140px] pointer-events-none rounded-full z-0" />

      <div className="max-w-6xl mx-auto px-6 pt-36 pb-24 relative z-10">
        {/* Header Section */}
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-white/8 bg-white/[0.02] text-[11px] font-semibold text-white/50 shadow-inner">
            <Sparkles size={11} className="text-white/60" />
            Pricing Plans
          </div>
          
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Start free. <span className="text-white/35">Pay as you grow.</span>
          </h1>
          
          <p className="text-white/40 text-sm font-light leading-relaxed max-w-lg mx-auto">
            Choose a plan that fits your academy today. Upgrade seamlessly as your enrollment grows.
          </p>

          {/* Dynamic Billing Cycle Switcher */}
          <div className="pt-4 flex items-center justify-center gap-3">
            <span className={`text-xs font-semibold transition-colors duration-200 ${billingCycle === "monthly" ? "text-white" : "text-white/40"}`}>
              Monthly
            </span>
            <button
              onClick={() => setBillingCycle(billingCycle === "monthly" ? "yearly" : "monthly")}
              className="w-10 h-5.5 rounded-full bg-white/10 border border-white/10 p-0.5 relative transition-all duration-300 cursor-pointer"
            >
              <div
                className={`w-4 h-4 rounded-full bg-white shadow transition-all duration-300 ${
                  billingCycle === "yearly" ? "translate-x-4.5" : "translate-x-0"
                }`}
              />
            </button>
            <div className="flex items-center gap-1.5">
              <span className={`text-xs font-semibold transition-colors duration-200 ${billingCycle === "yearly" ? "text-white" : "text-white/40"}`}>
                Yearly
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[9px] font-bold text-emerald-400 uppercase tracking-wide animate-pulse">
                Save 20%
              </span>
            </div>
          </div>

          {isAuth && subscription && (
            <div className="inline-block px-4 py-2 rounded-xl bg-white/[0.01] border border-white/6 text-xs text-white/40 mt-4 shadow-sm">
              Current plan: <span className="text-white font-bold">{subscription.plan?.displayName}</span>
              {subscription.currentPeriodEnd && (
                <span> · Renews {new Date(subscription.currentPeriodEnd).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
              )}
            </div>
          )}
        </div>

        <div className="max-w-lg mx-auto mb-8 text-sm text-amber-400 border border-amber-500/20 bg-amber-500/5 px-4 py-3 rounded-2xl text-center shadow-inner font-medium">
          Currently we are facing issues with automated payments. Please <Link to="/contact" className="underline hover:text-amber-300">contact us</Link> for onboarding and manual upgrades.
        </div>

        {errorMsg && (
          <div className="max-w-md mx-auto mb-12 text-sm text-rose-400 border border-rose-500/20 bg-rose-500/5 px-4 py-3 rounded-2xl text-center shadow-inner font-medium">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 w-full gap-3 text-white/30">
            <Loader2 size={28} className="animate-spin text-white/50" />
            <span className="text-xs font-semibold tracking-wider uppercase text-white/40">Fetching active rates…</span>
          </div>
        ) : (
          <>
            {/* Unified 5-Column Gap Table Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-px bg-white/6 rounded-xl overflow-hidden border border-white/6">
              {plans.map((plan) => {
                const price    = formatPrice(plan.priceInPaise, billingCycle);
                const current  = isCurrent(plan);
                const featured = isPro(plan);
                const tagline  = TAGLINES[plan.name] || "";

                return (
                  <div
                    key={plan.id}
                    className={`flex flex-col p-5 relative transition-all duration-300 ${
                      featured ? "bg-[#141414] hover:bg-[#161616]" : "bg-[#0a0a0a] hover:bg-[#0c0c0c]"
                    }`}
                  >
                    {/* Featured label header */}
                    <div className="flex items-center justify-between mb-4 h-6">
                      <span className="text-sm font-semibold text-white tracking-tight">{plan.displayName}</span>
                      {featured && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white text-black uppercase tracking-wide">
                          Popular
                        </span>
                      )}
                      {current && isAuth && !featured && (
                        <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-white/10 text-white/60 uppercase tracking-wide">
                          Active
                        </span>
                      )}
                    </div>

                    {/* Tagline */}
                    <p className="text-[10px] text-white/30 mb-5 min-h-[30px] font-light leading-normal leading-relaxed italic">
                      {tagline}
                    </p>

                    {/* Price Block */}
                    <div className="mb-5 flex flex-col justify-end min-h-[44px]">
                      <div className="flex items-baseline">
                        <span className="text-2xl font-bold text-white tracking-tight">{price.main}</span>
                        {price.sub && <span className="text-xs text-white/30 ml-1 font-light">{price.sub}</span>}
                      </div>
                      {price.periodLabel && (
                        <span className="text-[9px] text-emerald-400 font-medium tracking-wide mt-1 block">
                          {price.periodLabel}
                        </span>
                      )}
                    </div>

                    {/* Limits Specs - Standard Table Flex Rows */}
                    <div className="space-y-2.5 mb-6 text-xs border-t border-white/5 pt-4">
                      {[
                        ["Students", limitLabel(plan.maxStudents)],
                        ["Teachers", limitLabel(plan.maxTeachers)],
                        ["Batches",  limitLabel(plan.maxBatches)],
                      ].map(([label, val]) => (
                        <div key={label} className="flex items-center justify-between text-white/35">
                          <span className="font-light">{label}</span>
                          <span className="text-white/75 font-medium">{val}</span>
                        </div>
                      ))}
                    </div>

                    {/* Shimmer Buttons */}
                    {(() => {
                      const isDowngradeOrCurrent = isAuth && PLAN_ORDER.indexOf(plan.name) <= PLAN_ORDER.indexOf(currentPlan);
                      const isCtaDisabled = plan.name === "free" || isDowngradeOrCurrent;

                      return (
                        <button
                          id={`plan-cta-${plan.name}`}
                          onClick={() => handleClick(plan)}
                          disabled={isCtaDisabled || paying === plan.id}
                          className={`
                            w-full h-8 rounded-lg text-xs font-semibold mb-6 transition-all duration-200
                            flex items-center justify-center gap-1.5 cursor-pointer relative overflow-hidden
                            ${isCtaDisabled
                              ? "bg-white/5 text-white/25 cursor-default border border-white/5"
                              : featured
                                ? "bg-white text-black hover:bg-white/95 hover:shadow-[0_0_15px_rgba(255,255,255,0.12)] hover:scale-[1.02] active:scale-[0.98] after:absolute after:inset-0 after:bg-gradient-to-r after:from-transparent after:via-white/30 after:to-transparent after:translate-x-[-100%] hover:after:translate-x-[100%] after:transition-transform after:duration-700"
                                : "bg-white/6 text-white/50 hover:bg-white/10 hover:text-white hover:scale-[1.02] active:scale-[0.98]"
                            }
                            disabled:opacity-50 disabled:cursor-not-allowed
                          `}
                        >
                          {paying === plan.id ? (
                            <>
                              <Loader2 size={12} className="animate-spin" />
                              Processing
                            </>
                          ) : (
                            btnLabel(plan)
                          )}
                        </button>
                      );
                    })()}
                  </div>
                );
              })}
            </div>

            {/* Footer secure info */}
            <div className="mt-16 text-center space-y-4">
              <p className="text-xs text-white/25">
                All plans are billed monthly · Secure payments processed by Razorpay
              </p>
              <div>
                <Link
                  to={isAuth ? "/dashboard/billing" : "/login"}
                  className="inline-flex items-center gap-1 text-xs text-white/35 hover:text-white underline underline-offset-4 transition-colors"
                >
                  {isAuth ? "Manage your active billing profile" : "Already registered? Sign in to your dashboard"}
                </Link>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Email Prompt Modal for Guest Checkout */}
      {selectedPlanForGuest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-[420px] rounded-2xl border border-white/10 bg-[#0c0c0c] p-6 space-y-6 relative overflow-hidden shadow-2xl animate-fade-in-up text-left">
            {/* Subtle glow background */}
            <div className="absolute -top-20 -left-20 w-40 h-40 bg-white/[0.02] rounded-full blur-3xl pointer-events-none" />

            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-lg font-bold text-white tracking-tight">Checkout Details</h3>
                <p className="text-xs text-white/40 mt-1">
                  Subscribing to <span className="font-semibold text-white">{selectedPlanForGuest.displayName}</span> ({billingCycle})
                </p>
              </div>
              <button
                onClick={() => setSelectedPlanForGuest(null)}
                className="p-1 rounded-lg text-white/30 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleGuestCheckout} className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-white/45 block">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="Enter your email to start..."
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#080808] border border-white/8 rounded-lg text-sm text-white placeholder-white/20 outline-none focus:border-white/20 transition-all duration-300"
                />
              </div>

              {emailError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-xs font-medium text-rose-400 rounded-lg">
                  {emailError}
                </div>
              )}

              <button
                type="submit"
                disabled={paying === selectedPlanForGuest.id}
                className="w-full h-10 rounded-lg text-xs font-semibold bg-white text-black hover:bg-white/90 disabled:opacity-50 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {paying === selectedPlanForGuest.id ? (
                  <>
                    <Loader2 size={12} className="animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    Proceed to Payment
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
