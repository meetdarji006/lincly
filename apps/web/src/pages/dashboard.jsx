import React, { useState, useEffect } from "react";
import { useAuthStore } from "@/stores/auth-store";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { LinclyLogo } from "@lincly/ui-kit";
import {
  LayoutDashboard, Users, UserCog, BookOpen, IndianRupee, LogOut, Menu, X, CreditCard, ArrowUpRight, History, Plug2, MessageSquare, Loader2, Download, KeyRound
} from "lucide-react";

import { useLogoutMutation } from "@/hooks/useAuth";
import { getSubscriptionAPI } from "@/api/payments";
import { CommandPalette } from "@/components/CommandPalette";
import { ChangePasswordModal } from "@/components/ChangePasswordModal";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/dashboard/batches", label: "Batches", icon: BookOpen },
  { to: "/dashboard/students", label: "Students", icon: Users },
  { to: "/dashboard/teachers", label: "Teachers", icon: UserCog },
  { to: "/dashboard/fees", label: "Fees", icon: IndianRupee },
  { to: "/dashboard/billing", label: "Billing", icon: CreditCard },
  { to: "/dashboard/integrations", label: "Integrations", icon: Plug2 },
  { to: "/dashboard/audit", label: "Audit Trail", icon: History },
  { to: "/dashboard/contact", label: "Support", icon: MessageSquare },
];


export default function Dashboard() {
  const user = useAuthStore((s) => s.user);
  const subscription = useAuthStore((s) => s.subscription);
  const updateSubscription = useAuthStore((s) => s.updateSubscription);
  const institute = subscription?.institute;
  const { mutate: logout } = useLogoutMutation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  // PWA Installation Prompts and State
  const [installPromptEvent, setInstallPromptEvent] = useState(window.deferredPrompt || null);
  const [isAppInstalled, setIsAppInstalled] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    // Check standalone mode (PWA runs in separate container window already)
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
    if (isStandalone) {
      setIsAppInstalled(true);
      return;
    }

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      window.deferredPrompt = e;
      setInstallPromptEvent(e);
    };

    const handleAppInstalled = () => {
      setIsAppInstalled(true);
      setInstallPromptEvent(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    setIsInstalling(true);
    if (installPromptEvent) {
      installPromptEvent.prompt();
      const { outcome } = await installPromptEvent.userChoice;
      if (outcome === "accepted") {
        setInstallPromptEvent(null);
        setIsAppInstalled(true);
      }
      setIsInstalling(false);
    } else {
      // Small artificial delay for UX so they see the loading state
      setTimeout(() => {
        toast.info("To install on mobile, tap 'Share' then 'Add to Home Screen'. On desktop, look for the install icon in your URL bar.");
        setIsInstalling(false);
      }, 600);
    }
  };

  const location = useLocation();
  const isFree = !subscription?.plan || subscription.plan.name === "free";
  const planDisplay = subscription?.plan?.displayName || "Free";
  const isExpired = subscription?.status === "expired";
  const showExpiredOverlay = isExpired && location.pathname !== "/dashboard/billing";

  // Fetch subscription on mount if not already loaded
  useEffect(() => {
    if (!subscription && user?.role === "owner") {
      getSubscriptionAPI()
        .then(updateSubscription)
        .catch(() => { });
    }
  }, []);

  const handleLogout = () => logout();
  const handleNavClick = () => setSidebarOpen(false);

  return (
    <div className="h-screen bg-black flex overflow-hidden">
      <CommandPalette />
      {/* Mobile Header */}
      <div className="fixed top-0 left-0 right-0 z-40 bg-black/95 backdrop-blur-md border-b border-white/5 flex items-center justify-between px-4 py-3 lg:hidden">
        <Link to="/"><LinclyLogo size={32} /></Link>
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-2 text-white/50 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
        >
          <Menu size={22} />
        </button>
      </div>

      {/* Sidebar Overlay (mobile) */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50
          w-[240px] shrink-0 bg-[#080808] border-r border-white/5
          flex flex-col h-full overflow-y-auto
          transform transition-transform duration-300 ease-in-out
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0
        `}
      >
        <div className="p-5 flex items-center justify-between border-b border-white/5 mb-4">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            {institute?.logoUrl ? (
              <img
                src={institute.logoUrl}
                alt={institute.name}
                className="w-8 h-8 rounded-lg object-contain bg-white/5 p-0.5 border border-white/10 shrink-0"
              />
            ) : (
              <LinclyLogo size={28} className="shrink-0" />
            )}
            <div className="min-w-0">
              <span
                className="text-xs font-bold text-white block truncate"
                style={institute?.brandColor ? { color: institute.brandColor } : {}}
              >
                {institute?.name || ""}
              </span>
              {institute?.tagline && (
                <span className="text-[10px] text-white/35 block truncate">{institute.tagline}</span>
              )}
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-1.5 text-white/30 hover:text-white lg:hidden rounded-lg hover:bg-white/5 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Plan badge */}
        <div className="px-4 mb-2">
          <div className="flex items-center justify-between px-3 py-2 rounded-lg border border-white/5 bg-white/[0.01]">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-accent-400" />
              <span className="text-[11px] text-white/60 font-semibold">{planDisplay} Plan</span>
            </div>
            {isFree && (
              <Link
                to="/dashboard/billing"
                className="text-[11px] text-accent-400 hover:text-accent-300 font-bold transition-colors"
              >
                Upgrade →
              </Link>
            )}
          </div>
        </div>

        {/* Branding Active indicator */}
        {user?.role === "owner" && (institute?.logoUrl || institute?.brandColor || institute?.tagline) && (
          <div className="px-4 mb-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-emerald-500/10 bg-emerald-500/5 text-emerald-400 text-[10px] font-medium transition-all duration-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Custom Branding Active
            </div>
          </div>
        )}

        <nav className="flex-1 px-3 space-y-1 mt-1">
          {NAV_ITEMS.map((item, index) => {
            const Icon = item.icon;
            const isSecondary = index === 5; // Billing and onwards
            return (
              <React.Fragment key={item.to}>
                {isSecondary && (
                  <div className="my-3 border-t border-white/5" />
                )}
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={handleNavClick}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ${isActive
                      ? "text-white bg-white/[0.06] border-l-2 border-accent-400 pl-[10px] -ml-[1px] rounded-r-lg rounded-l-none font-semibold"
                      : "text-white/40 hover:text-white hover:bg-white/[0.02]"
                    }`
                  }
                >
                  <Icon size={17} strokeWidth={1.8} className="shrink-0" />
                  <span className="text-[13px]">{item.label}</span>
                </NavLink>
              </React.Fragment>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/5 bg-[#050505]">
          <div className="flex items-center gap-3 px-1 mb-4">
            <div className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-sm font-semibold text-white shrink-0 uppercase">
              {user?.name ? user.name[0] : "A"}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
              <p className="text-xs text-white/35 truncate mt-0.5">{user?.email}</p>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            {!isAppInstalled && (
              <button
                onClick={handleInstallApp}
                disabled={isInstalling}
                className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-lg text-xs font-bold bg-white text-black hover:bg-white/90 active:scale-[0.98] transition-all shadow disabled:opacity-80 disabled:cursor-not-allowed cursor-pointer"
              >
                {isInstalling ? (
                  <Loader2 size={14} className="animate-spin shrink-0" />
                ) : (
                  <Download size={14} className="shrink-0" />
                )}
                <span className="truncate">Install</span>
              </button>
            )}

            <button
              onClick={() => setIsChangePasswordOpen(true)}
              className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-lg text-xs font-semibold text-white/40 hover:text-white hover:bg-white/5 border border-white/5 hover:border-white/10 transition-all cursor-pointer mb-2"
            >
              <KeyRound size={14} className="shrink-0" />
              <span>Change Password</span>
            </button>

            <button
              onClick={handleLogout}
              className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-lg text-xs font-semibold text-rose-400/60 hover:text-rose-400 hover:bg-rose-500/10 border border-white/5 hover:border-rose-500/20 transition-all cursor-pointer"
            >
              <LogOut size={14} className="shrink-0" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      <ChangePasswordModal isOpen={isChangePasswordOpen} onClose={() => setIsChangePasswordOpen(false)} />

      {/* Main Content */}
      <main id="main-scroll-container" className="flex-1 overflow-y-auto h-full pt-[60px] lg:pt-0 min-w-0">
        {/* Free plan upgrade banner */}
        {isFree && user?.role === "owner" && (
          <div className="border-b border-white/8 bg-white/[0.02] px-6 py-2.5 flex items-center justify-between gap-4">
            <p className="text-xs text-white/40">
              You're on the <span className="text-white/60">Free plan</span> — limited to 30 students, 1 teacher, 2 batches.
            </p>
            <Link
              to="/dashboard/billing"
              className="flex items-center gap-1 text-xs font-medium text-white/60 hover:text-white transition-colors shrink-0"
            >
              Upgrade <ArrowUpRight size={11} />
            </Link>
          </div>
        )}

        <div className="p-5 sm:p-6 lg:p-8 max-w-[1400px] mx-auto min-w-0">
          {showExpiredOverlay ? (
            <div className="flex flex-col items-center justify-center min-h-[60vh] bg-white/[0.01] border border-white/10 backdrop-blur-md rounded-2xl p-8 text-center max-w-lg mx-auto my-12 relative overflow-hidden shadow-2xl">
              {/* Subtle glowing underlight */}
              <div className="absolute -top-24 -left-24 w-48 h-48 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="w-16 h-16 bg-rose-500/10 border border-rose-500/20 rounded-full flex items-center justify-center text-rose-400 mb-6 shadow-[0_0_15px_rgba(239,68,68,0.1)]">
                <CreditCard size={28} />
              </div>

              <h2 className="text-2xl font-bold text-white mb-3 tracking-tight">Your Subscription Has Expired</h2>

              <p className="text-white/40 text-sm leading-relaxed mb-8 max-w-sm">
                Your premium plan is currently inactive. Please renew your subscription to reactivate all batches, students management, and premium analytics.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
                <Link
                  to="/dashboard/billing"
                  className="px-6 py-2.5 rounded-full bg-white text-black font-semibold text-sm hover:bg-white/90 active:scale-95 transition-all shadow-[0_4px_15px_rgba(255,255,255,0.15)] flex items-center justify-center gap-1"
                >
                  Renew Subscription <ArrowUpRight size={14} />
                </Link>
                <Link
                  to="/pricing"
                  className="px-6 py-2.5 rounded-full border border-white/10 bg-white/[0.02] text-white font-medium text-sm hover:bg-white/5 active:scale-95 transition-all flex items-center justify-center"
                >
                  View Plans
                </Link>
              </div>
            </div>
          ) : (
            <Outlet />
          )}
        </div>
      </main>
    </div>
  );
}
