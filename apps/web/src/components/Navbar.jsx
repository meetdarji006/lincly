import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { LinclyLogo } from "@lincly/ui-kit";
import { ArrowRight } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";

export default function Navbar({ forceSolid = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 20);
    }
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleNavClick = (e, targetId) => {
    if (location.pathname === "/") {
      e.preventDefault();
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  const isLanding = location.pathname === "/";
  const showCapsule = forceSolid || scrolled || !isLanding;

  return (
    <div className="fixed top-0 left-0 right-0 z-50 w-full flex flex-col items-center">
      {/* Top Banner */}
      <div 
        className={`w-full flex items-center justify-center overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          showCapsule ? "h-0 opacity-0 border-transparent" : "h-10 opacity-100 bg-white/[0.04] backdrop-blur-sm border-b border-white/10"
        }`}
      >
        <div className="flex items-center gap-2.5 text-xs text-white/60">
          {/* Pulsing indicator */}
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-40"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-white/80"></span>
          </span>
          
          <span className="font-light">Are you a student or teacher?</span>
          
          <a 
            href="https://app.lincly.me/login" 
            className="text-white font-semibold flex items-center gap-1.5 hover:opacity-80 transition-opacity group"
          >
            Access Portal
            <ArrowRight size={13} className="text-white/50 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
          </a>
        </div>
      </div>

      <div
        className={`w-full flex justify-center transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          showCapsule ? "pt-4 px-4 sm:px-6" : "pt-0 px-0"
        }`}
      >
        <nav
          className={`w-full flex items-center justify-between transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            showCapsule
              ? "max-w-5xl h-14 px-6 bg-[#0c0c0c]/80 border border-white/8 border-t-white/18 border-b-white/4 rounded-full backdrop-blur-xl shadow-[0_20px_40px_rgba(0,0,0,0.5)]"
              : "max-w-6xl h-20 px-6 lg:px-0 bg-transparent border border-transparent rounded-none"
          }`}
        >
          <Link to="/" className="flex items-center gap-2.5 hover:opacity-90 transition-opacity">
            <LinclyLogo size={showCapsule ? 26 : 30} className="transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]" />
          </Link>

          {/* Links with Tactical Locator Dots */}
          <div className="hidden md:flex items-center gap-1.5 text-xs font-semibold text-white/50">
            <Link
              to="/#features"
              onClick={(e) => handleNavClick(e, "features")}
              className="relative group px-3.5 py-1.5 rounded-full hover:bg-white/[0.04] hover:text-white transition-all duration-200"
            >
              Features
              <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-[3px] h-[3px] rounded-full bg-white opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
            </Link>
            <Link
              to="/pricing"
              className="relative group px-3.5 py-1.5 rounded-full hover:bg-white/[0.04] hover:text-white transition-all duration-200"
            >
              Pricing
              <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-[3px] h-[3px] rounded-full bg-white opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
            </Link>
            <Link
              to="/contact"
              className="relative group px-3.5 py-1.5 rounded-full hover:bg-white/[0.04] hover:text-white transition-all duration-200"
            >
              Contact
              <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-[3px] h-[3px] rounded-full bg-white opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
            </Link>
          </div>

          {/* Interactive Shimmer Primary CTAs */}
          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <button
                onClick={() => navigate("/dashboard")}
                className={`flex items-center gap-1.5 font-bold text-white bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/15 rounded-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] relative overflow-hidden group ${
                  showCapsule ? "text-[11px] px-3.5 py-1.5" : "text-xs px-4 py-2"
                }`}
              >
                Dashboard <ArrowRight size={13} className="text-white/60 group-hover:translate-x-0.5 transition-transform" />
              </button>
            ) : (
              <>
                <Link to="/login" className="text-xs font-bold text-white/50 hover:text-white transition-colors hidden sm:block">
                  Log in
                </Link>
                <Link
                  to="/register"
                  className={`rounded-full bg-white text-black font-bold flex items-center justify-center hover:bg-white/95 hover:shadow-[0_0_25px_rgba(255,255,255,0.18)] active:scale-[0.98] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] relative overflow-hidden after:absolute after:inset-0 after:bg-gradient-to-r after:from-transparent after:via-white/30 after:to-transparent after:translate-x-[-100%] hover:after:translate-x-[100%] after:transition-transform after:duration-700 ${
                    showCapsule ? "text-[11px] h-8.5 px-4" : "text-xs h-10 px-5"
                  }`}
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </div>
  );
}
