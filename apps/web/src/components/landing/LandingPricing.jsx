import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getPlansAPI } from "@/api/payments";

function formatPrice(paise) {
  if (paise === 0) return { main: "Free", sub: "" };
  let monthlyPrice = paise / 100;
  return {
    main: `₹${monthlyPrice.toLocaleString("en-IN")}`,
    sub: "/mo",
  };
}

function limitLabel(n) {
  return n === -1 ? "∞" : n;
}

export default function LandingPricing() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getPlansAPI()
      .then(setPlans)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-px bg-white/6 rounded-xl overflow-hidden border border-white/6">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex flex-col p-5 bg-[#0a0a0a] animate-pulse">
            <div className="h-4 bg-white/10 rounded w-1/2 mb-6"></div>
            <div className="h-8 bg-white/10 rounded w-2/3 mb-6"></div>
            <div className="space-y-3 mb-6">
              <div className="h-3 bg-white/10 rounded w-full"></div>
              <div className="h-3 bg-white/10 rounded w-full"></div>
              <div className="h-3 bg-white/10 rounded w-full"></div>
            </div>
            <div className="h-8 bg-white/10 rounded w-full"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-px bg-white/6 rounded-xl overflow-hidden border border-white/6">
      {plans.map((plan) => {
        const price = formatPrice(plan.priceInPaise);
        const isPro = plan.name === "pro";
        return (
          <div key={plan.id} className={`flex flex-col p-5 ${isPro ? "bg-[#141414]" : "bg-[#0a0a0a]"}`}>
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-semibold text-white">{plan.displayName}</span>
              {isPro && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white text-black uppercase tracking-wide">
                  Popular
                </span>
              )}
            </div>
            <div className="mb-5 flex items-baseline">
              <span className="text-2xl font-bold text-white tracking-tight">{price.main}</span>
              {price.sub && <span className="text-xs text-white/30 ml-1 font-light">{price.sub}</span>}
            </div>
            <div className="space-y-1.5 mb-5 text-xs border-t border-white/5 pt-4">
              {[
                ["Students", limitLabel(plan.maxStudents)],
                ["Teachers", limitLabel(plan.maxTeachers)],
                ["Batches", limitLabel(plan.maxBatches)],
              ].map(([label, val]) => (
                <div key={label} className="flex items-center justify-between text-white/35">
                  <span className="font-light">{label}</span>
                  <span className="text-white/55 font-medium">{val}</span>
                </div>
              ))}
            </div>
            <Link
              to={plan.name === "free" ? "/register" : "/pricing"}
              className={`w-full h-8 rounded-lg text-xs font-semibold flex items-center justify-center transition-colors mt-auto ${
                isPro
                  ? "bg-white text-black hover:bg-white/90"
                  : "bg-white/6 text-white/50 hover:bg-white/10 hover:text-white"
              }`}
            >
              {plan.name === "free" ? "Get started" : "Subscribe"}
            </Link>
          </div>
        );
      })}
    </div>
  );
}
