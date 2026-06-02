import { useMemo, useState, useEffect } from "react";
import { ArrowUpRight } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { toast } from "@/stores/toast-store";
import { Link, NavLink, Outlet } from "react-router-dom";
import { LinclyLogo } from "@lincly/ui-kit";
import {
  LayoutDashboard,
  ClipboardList,
  ClipboardCheck,
  TrendingUp,
  Library,
  LogOut,
  GraduationCap,
  UserCog,
  Users,
  Download,
} from "lucide-react";
import { useLogoutMutation } from "@/hooks/useAuth";
import { ROLES } from "@lincly/shared/constants";

export default function Dashboard() {
  const user = useAuthStore((s) => s.user);
  const isExpired = useAuthStore((s) => s.isExpired);
  const { mutate: logout } = useLogoutMutation();

  // PWA Installation Prompts and State
  const [installPromptEvent, setInstallPromptEvent] = useState(window.deferredPrompt || null);
  const [isAppInstalled, setIsAppInstalled] = useState(false);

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
    if (installPromptEvent) {
      installPromptEvent.prompt();
      const { outcome } = await installPromptEvent.userChoice;
      if (outcome === "accepted") {
        setInstallPromptEvent(null);
        setIsAppInstalled(true);
      }
    } else {
      setTimeout(() => {
        toast.info("To install on mobile, tap 'Share' then 'Add to Home Screen'. On desktop, look for the install icon in your URL bar.");
      }, 600);
    }
  };

  const navItems = useMemo(() => {
    const isTeacher = user?.role === ROLES.TEACHER;
    const items = [
      { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
    ];

    if (isTeacher) {
      items.push({ to: "/dashboard/students", label: "Students", icon: Users });
    }

    items.push(
      { to: "/dashboard/attendance", label: "Attendance", icon: ClipboardCheck },
      { to: "/dashboard/tests", label: "Tests", icon: TrendingUp },
      { to: "/dashboard/assignments", label: "Assignments", icon: ClipboardList },
      { to: "/dashboard/materials", label: "Materials", icon: Library }
    );
    return items;
  }, [user?.role]);

  const RoleIcon = user?.role === ROLES.TEACHER ? UserCog : GraduationCap;
  const roleLabel = user?.role === ROLES.TEACHER ? "Teacher" : "Student";

  return (
    <div className="h-screen bg-black flex flex-col lg:flex-row overflow-hidden font-sans text-white">

      {/* MOBILE TOP BAR */}
      <header className="lg:hidden flex items-center justify-between px-5 py-3 bg-black/95 backdrop-blur-md border-b border-white/5 z-40 shrink-0 sticky top-0">
        <Link to="/dashboard" className="flex items-center gap-2">
          <LinclyLogo size={32} />
        </Link>
        <div className="flex items-center gap-2">
          {!isAppInstalled && (
            <button
              onClick={handleInstallApp}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-black bg-white hover:bg-white/90 rounded-lg transition-all active:scale-95 shadow-md"
              aria-label="Install App"
            >
              <Download size={14} />
              <span className="font-semibold">Install</span>
            </button>
          )}
          <button
            onClick={() => logout()}
            className="p-2 text-white/40 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-all active:scale-95"
            aria-label="Logout"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* DESKTOP SIDEBAR */}
      <aside className="hidden lg:flex w-[260px] flex-col bg-[#080808] border-r border-white/5 shrink-0 z-50">
        <div className="p-6 pb-4">
          <Link to="/dashboard" className="inline-block hover:opacity-80 transition-opacity">
            <LinclyLogo size={32} />
          </Link>
          <div className="mt-8 flex items-center gap-2.5 px-3 py-2 rounded-lg bg-white/[0.02] border border-white/8">
            <div className="p-1 rounded-md bg-white/5 text-white/50">
              <RoleIcon size={14} />
            </div>
            <span className="text-[10px] font-semibold text-white/50 uppercase tracking-widest">{roleLabel}</span>
          </div>
        </div>

        <nav className="flex-1 px-4 py-2 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `group flex items-center gap-3.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${isActive
                    ? "text-white bg-white/5"
                    : "text-white/40 hover:text-white hover:bg-white/[0.02]"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} className={isActive ? "scale-105 transition-transform text-white" : "transition-transform group-hover:scale-105 text-white/40 group-hover:text-white"} />
                    {item.label}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* PWA Download Button - hidden if already installed */}
        {!isAppInstalled && (
          <div className="px-4 mb-2 animate-fade-in">
            <button
              onClick={handleInstallApp}
              className="flex items-center justify-center gap-2 px-3 py-2 w-full rounded-lg text-xs font-semibold bg-white text-black hover:bg-white/90 active:scale-95 transition-all shadow-md cursor-pointer"
            >
              <ArrowUpRight size={13} className="rotate-45" />
              Install Portal App
            </button>
          </div>
        )}

        <div className="p-4 m-4 mt-auto rounded-2xl bg-white/[0.02] border border-white/8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-white font-semibold shrink-0">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
              <p className="text-xs text-white/35 truncate mt-0.5">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={() => logout()}
            className="flex items-center justify-center gap-2 w-full py-2 rounded-lg text-sm font-medium text-white/40 hover:text-white hover:bg-white/5 transition-colors"
          >
            <LogOut size={16} className="text-white/40" />
            Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 overflow-y-auto min-w-0 bg-black pb-[80px] lg:pb-0 relative">
        <div className="max-w-[1400px] mx-auto p-4 sm:p-6 lg:p-8 animate-fade-in-up">
          {isExpired ? (
            <div className="flex flex-col items-center justify-center min-h-[60vh] bg-white/[0.01] border border-white/10 backdrop-blur-md rounded-2xl p-8 text-center max-w-lg mx-auto my-12 relative overflow-hidden shadow-2xl">
              {/* Subtle glowing underlight */}
              <div className="absolute -top-24 -left-24 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-orange-600/10 rounded-full blur-3xl pointer-events-none" />

              <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/20 rounded-full flex items-center justify-center text-amber-400 mb-6 shadow-[0_0_15px_rgba(245,158,11,0.1)]">
                <GraduationCap size={28} />
              </div>

              <h2 className="text-2xl font-bold text-white mb-3 tracking-tight">Access Suspended</h2>

              <p className="text-white/40 text-sm leading-relaxed mb-6 max-w-sm">
                Your institute's subscription has expired. Please contact administration to restore access to your portal dashboard and batches.
              </p>

              <p className="text-white/40 text-xs mb-4">
                Ask your institute owner to renew billing in the admin dashboard, or contact support.
              </p>
              <a
                href="mailto:meet.lincly@gmail.com"
                className="text-xs text-amber-400/80 font-medium px-4 py-2 bg-amber-500/5 border border-amber-500/10 rounded-full hover:bg-amber-500/10 transition-colors"
              >
                Email meet.lincly@gmail.com
              </a>
            </div>
          ) : (
            <Outlet />
          )}
        </div>
      </main>

      {/* MOBILE BOTTOM NAV */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-black/95 backdrop-blur-md border-t border-white/5 flex items-center justify-around px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center w-full gap-1 p-1.5 rounded-xl text-[10px] sm:text-xs font-semibold transition-colors active:scale-95 ${isActive
                  ? "text-white"
                  : "text-white/40 hover:text-white"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} className={isActive ? "scale-105 transition-transform mb-0.5" : "transition-transform mb-0.5"} />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
