import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "@/stores/auth-store";
import {
  getWhatsappSettingsAPI,
  connectWhatsappAPI,
  disconnectWhatsappAPI,
  updateBrandingAPI,
} from "@/api/integrations";
import {
  MessageCircle, Palette, Lock, CheckCircle2, AlertCircle,
  Loader2, ArrowUpRight, Unplug, Upload, X, Plug,
} from "lucide-react";

// ─── Plan tier helper ─────────────────────────────────────────────────────────
const PLAN_HIERARCHY = ["free", "base", "starter", "pro", "max"];
function isPlanAtLeast(currentPlan, required) {
  return PLAN_HIERARCHY.indexOf(currentPlan) >= PLAN_HIERARCHY.indexOf(required);
}

// ─── Frosted Glass Lock Overlay ───────────────────────────────────────────────
function PremiumLock({ title, description }) {
  return (
    <div className="relative rounded-2xl border border-white/5 overflow-hidden bg-[var(--color-surface-elevated)] flex flex-col items-center justify-center text-center p-10 sm:p-12 min-h-[300px]">
      <div className="relative z-10 flex flex-col items-center">
        <div className="mb-5">
          <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center shadow-lg backdrop-blur-md">
            <Lock size={24} className="text-white/80" />
          </div>
        </div>
        <h3 className="text-lg font-semibold text-white mb-2 tracking-tight">{title}</h3>
        <p className="text-sm text-white/50 leading-relaxed max-w-sm mb-6">{description}</p>
        <Link
          to="/pricing"
          id="integrations-upgrade-cta"
          className="group inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-black font-semibold text-sm transition-all hover:bg-white/90 active:scale-95 shadow-[0_0_20px_rgba(255,255,255,0.1)]"
        >
          <span>Upgrade to Pro to Unlock</span>
          <ArrowUpRight size={16} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>
    </div>
  );
}

// ─── WhatsApp Section ─────────────────────────────────────────────────────────
function WhatsAppSection({ canAccess, metaAppId, configId }) {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sdkReady, setSdkReady] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const connectTimeoutRef = useRef(null);
  const embeddedSignupRef = useRef(null);

  // Capture WABA + phone IDs from Meta Embedded Signup postMessage (fires during FB.login)
  useEffect(() => {
    if (!canAccess) return;

    function handleEmbeddedSignupMessage(event) {
      if (
        event.origin !== "https://www.facebook.com" &&
        event.origin !== "https://web.facebook.com"
      ) {
        return;
      }

      try {
        const payload = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (payload?.type !== "WA_EMBEDDED_SIGNUP") return;

        if (payload.event === "FINISH" || payload.event === "FINISH_ONLY_WABA") {
          embeddedSignupRef.current = payload.data || null;
        } else if (payload.event === "CANCEL") {
          embeddedSignupRef.current = null;
        }
      } catch {
        // Ignore unrelated postMessage payloads
      }
    }

    window.addEventListener("message", handleEmbeddedSignupMessage);
    return () => window.removeEventListener("message", handleEmbeddedSignupMessage);
  }, [canAccess]);

  // Load settings
  useEffect(() => {
    if (!canAccess) { setLoading(false); return; }
    getWhatsappSettingsAPI()
      .then(setSettings)
      .catch(() => setSettings({ connected: false, phoneNumber: null }))
      .finally(() => setLoading(false));
  }, [canAccess]);

  // Load + initialise Facebook SDK
  // IMPORTANT: FB.login REQUIRES HTTPS. The Vite dev server is configured with
  // `server.https: true` so this works locally too.
  useEffect(() => {
    if (!canAccess) return;
    if (!metaAppId) return; // guard: don't load SDK if App ID is missing

    function initFB() {
      window.FB.init({
        appId: metaAppId,
        autoLogAppEvents: true,
        cookie: true,
        xfbml: false,
        version: "v25.0",
      });
      setSdkReady(true);
    }

    // If SDK is already loaded (e.g. cached / HMR), re-init with our appId
    if (window.FB) {
      initFB();
      return;
    }

    // Set up the async init callback BEFORE injecting the script
    window.fbAsyncInit = function () {
      initFB();
    };

    if (!document.getElementById("facebook-jssdk")) {
      const script = document.createElement("script");
      script.id = "facebook-jssdk";
      script.src = "https://connect.facebook.net/en_US/sdk.js";
      script.async = true;
      script.defer = true;
      script.crossOrigin = "anonymous";
      script.onerror = () => {
        setError("Failed to load Facebook SDK. Check your network connection and ad-blockers.");
      };
      document.body.appendChild(script);
    }

    return () => {
      // Clean up timeout on unmount
      if (connectTimeoutRef.current) clearTimeout(connectTimeoutRef.current);
    };
  }, [canAccess, metaAppId]);

  const handleConnect = useCallback(() => {
    // Guard: SDK not ready
    if (!sdkReady) {
      setError("Facebook SDK is still loading. Please wait a moment and try again.");
      return;
    }
    // Guard: missing App ID
    if (!metaAppId) {
      setError("Meta App ID is not configured. Set VITE_META_APP_ID in apps/web/.env and restart the dev server.");
      return;
    }
    if (!configId) {
      setError("WhatsApp Configuration ID is not configured. Set VITE_WHATSAPP_CONFIG_ID in apps/web/.env and restart the dev server.");
      return;
    }
    // Guard: HTTP (Meta requires HTTPS for FB.login)
    if (window.location.protocol === "http:" && window.location.hostname !== "localhost") {
      setError("WhatsApp connect requires HTTPS. Please access the app over HTTPS.");
      return;
    }

    setError("");
    setConnecting(true);
    embeddedSignupRef.current = null;

    // Safety net: auto-reset connecting state after 90 seconds in case
    // the FB popup is blocked or the callback never fires.
    connectTimeoutRef.current = setTimeout(() => {
      setConnecting(false);
      setError("Connection timed out. If a popup was blocked, please allow popups for this site and try again.");
    }, 90_000);

    // ⚠️  CRITICAL: FB.login callback MUST be a plain function, NOT async.
    // Meta SDK checks typeof callback === "function" and rejects async functions
    // with "Expression is of type asyncfunction" error. Use .then() instead.
    window.FB.login(
      function (response) {
        if (connectTimeoutRef.current) {
          clearTimeout(connectTimeoutRef.current);
          connectTimeoutRef.current = null;
        }

        // User closed the popup or dismissed
        if (!response || response.status === "unknown") {
          setConnecting(false);
          return;
        }

        const authCode = response.authResponse?.code;
        if (!authCode) {
          setConnecting(false);
          setError("Authorization was not completed. Please try again and grant all requested permissions.");
          return;
        }

        // Exchange immediately — Meta codes expire in ~30 seconds
        const signupHints = embeddedSignupRef.current || {};
        signupHints.redirect_uri = window.location.href.split('#')[0];
        
        connectWhatsappAPI(authCode, signupHints)
          .then(function (result) {
            setSettings(result);
            setToast("✅ WhatsApp Business connected successfully!");
            setTimeout(() => setToast(""), 4000);
          })
          .catch(function (err) {
            setError(
              err.response?.data?.error?.message ||
              err.message ||
              "Connection failed. Please try again."
            );
          })
          .finally(function () {
            setConnecting(false);
          });
      },
      {
        config_id: configId,
        response_type: "code",
        override_default_response_type: true,
        extras: {
          setup: {},
        },
      }
    );
  }, [sdkReady, metaAppId, configId]);

  const handleDisconnect = useCallback(async () => {
    if (!window.confirm("Disconnect your WhatsApp Business number? Notifications will fall back to the shared Lincly number.")) return;
    setDisconnecting(true);
    setError("");
    try {
      await disconnectWhatsappAPI();
      setSettings({ connected: false, phoneNumber: null });
      setToast("WhatsApp Business disconnected.");
      setTimeout(() => setToast(""), 3000);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Disconnect failed. Please try again.");
    } finally {
      setDisconnecting(false);
    }
  }, []);

  if (!canAccess) {
    return (
      <PremiumLock
        title="🔒 Custom WhatsApp Branding"
        description="Send automated attendance, test grades, and fee alerts directly from your coaching center's own phone number (with your logo)."
      />
    );
  }

  return (
    <div className="rounded-2xl border border-white/10 overflow-hidden bg-white/[0.02] transition-colors hover:border-white/20">
      {/* Header */}
      <div className="px-6 py-5 border-b border-white/5 flex items-start justify-between gap-4 bg-white/[0.01]">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#25D366]/10 border border-[#25D366]/20 flex items-center justify-center shrink-0">
            <MessageCircle size={22} className="text-[#25D366]" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white tracking-tight">WhatsApp Business</h2>
            <p className="text-xs text-white/50 mt-0.5">Send automated alerts from your own coaching number</p>
          </div>
        </div>

        {/* Status badge */}
        {!loading && (
          <div className={`flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full border shadow-sm backdrop-blur-md ${settings?.connected && !settings?.tokenExpired
              ? "bg-[var(--color-light-sea-green)]/10 border-[var(--color-light-sea-green)]/30 text-[var(--color-light-sea-green)]"
              : settings?.connected && settings?.tokenExpired
                ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
                : "bg-white/5 border-white/10 text-white/40"
            }`}>
            <span className={`w-2 h-2 rounded-full ${settings?.connected && !settings?.tokenExpired
                ? "bg-[var(--color-light-sea-green)] animate-pulse shadow-glow"
                : settings?.connected && settings?.tokenExpired
                  ? "bg-amber-400"
                  : "bg-white/20"
              }`} />
            {settings?.connected && !settings?.tokenExpired
              ? "Connected"
              : settings?.connected && settings?.tokenExpired
                ? "Token Expired"
                : "Not connected"}
          </div>
        )}
      </div>

      {/* Body */}
      <div className="relative p-6 sm:p-8">
        {loading ? (
          <div className="flex items-center justify-center gap-3 text-white/40 text-sm py-8">
            <Loader2 size={18} className="animate-spin text-white/50" /> Loading integration details…
          </div>
        ) : settings?.connected ? (
          <div className="space-y-6">
            {/* Token expired warning */}
            {settings.tokenExpired && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 animate-in fade-in slide-in-from-top-2">
                <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0">
                  <AlertCircle size={16} className="text-amber-400" />
                </div>
                <div className="pt-1">
                  <p className="text-xs font-semibold text-amber-400 mb-0.5">Reconnect Required</p>
                  <p className="text-xs text-amber-300/80 leading-relaxed">
                    Your WhatsApp Business token has expired. Notifications are currently paused.
                    Click Reconnect below to restore messaging.
                  </p>
                </div>
              </div>
            )}
            <div className="flex items-center gap-4 p-4 rounded-xl bg-[var(--color-light-sea-green)]/5 border border-[var(--color-light-sea-green)]/20">
              <div className="w-10 h-10 rounded-full bg-[var(--color-light-sea-green)]/20 flex items-center justify-center shrink-0">
                <CheckCircle2 size={20} className="text-[var(--color-light-sea-green)]" />
              </div>
              <div>
                <p className="text-xs font-medium text-[var(--color-light-sea-green)]/80 uppercase tracking-wider mb-0.5">Connected Number</p>
                <p className="text-lg text-white font-mono tracking-tight">{settings.phoneNumber || "••••••••••"}</p>
              </div>
            </div>
            <p className="text-sm text-white/50 leading-relaxed max-w-lg">
              {settings.tokenExpired
                ? "Your number is still linked, but the access token must be refreshed before messages can be sent again."
                : "Your coaching center's WhatsApp number is active and ready. Automated attendance, fee, and test notifications will now be routed through this number."}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              {settings.tokenExpired && (
                <button
                  id="whatsapp-reconnect-btn"
                  onClick={handleConnect}
                  disabled={connecting || !sdkReady || !metaAppId || !configId}
                  className="flex items-center gap-2 text-sm font-semibold px-5 py-2.5 rounded-xl bg-[#25D366] text-black hover:bg-[#25D366]/90 disabled:opacity-50 transition-all active:scale-95"
                >
                  {connecting ? (
                    <><Loader2 size={16} className="animate-spin" /> Reconnecting…</>
                  ) : (
                    <><Plug size={16} /> Reconnect WhatsApp</>
                  )}
                </button>
              )}
              <button
                id="whatsapp-disconnect-btn"
                onClick={handleDisconnect}
                disabled={disconnecting}
                className="group flex items-center gap-2 text-sm font-medium px-5 py-2.5 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:border-red-500/50 disabled:opacity-50 transition-all active:scale-95 shadow-[0_0_15px_rgba(239,68,68,0.1)] hover:shadow-[0_0_20px_rgba(239,68,68,0.2)]"
              >
                {disconnecting ? <Loader2 size={16} className="animate-spin" /> : <Unplug size={16} className="transition-transform group-hover:scale-110" />}
                {disconnecting ? "Disconnecting…" : "Disconnect Number"}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <p className="text-sm text-white/60 leading-relaxed max-w-2xl">
              Connect your WhatsApp Business Account to establish trust and brand presence. Send vital updates directly from your coaching center's verified profile.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-2">
              {[
                { icon: "📊", label: "Attendance alerts", desc: "Daily absent/present" },
                { icon: "💰", label: "Fee reminders", desc: "Automated follow-ups" },
                { icon: "📝", label: "Test results", desc: "Instant score delivery" },
              ].map((item) => (
                <div key={item.label} className="group p-4 rounded-xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] hover:border-white/10 transition-all duration-300">
                  <div className="text-2xl mb-2 transition-transform group-hover:scale-110 origin-left">{item.icon}</div>
                  <h3 className="text-sm font-medium text-white/80 group-hover:text-white transition-colors">{item.label}</h3>
                  <p className="text-[11px] text-white/40 mt-1">{item.desc}</p>
                </div>
              ))}
            </div>

            <div className="pt-6 border-t border-white/5">
              <div className="flex items-center gap-3 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-sm">
                <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center shrink-0">
                  <Plug size={16} className="text-blue-400" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-blue-400">Coming Soon</h4>
                  <p className="text-blue-300/80 mt-0.5 leading-relaxed">
                    We are currently finalizing the Meta API review for this integration. Please check back later.
                  </p>
                </div>
              </div>

              {/* --- Temporarily hidden while debugging Meta API issues ---
              {!metaAppId && (
                <div className="flex items-start gap-3 p-3 mb-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs">
                  <AlertCircle size={14} className="text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-amber-300/80 leading-relaxed">
                    <span className="font-semibold text-amber-400">Config missing. </span>
                    Set <code className="bg-white/10 px-1 py-0.5 rounded font-mono">VITE_META_APP_ID</code> in <code className="bg-white/10 px-1 py-0.5 rounded font-mono">apps/web/.env</code> and restart the dev server.
                  </p>
                </div>
              )}

              {metaAppId && !configId && (
                <div className="flex items-start gap-3 p-3 mb-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs">
                  <AlertCircle size={14} className="text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-amber-300/80 leading-relaxed">
                    <span className="font-semibold text-amber-400">Config missing. </span>
                    Set <code className="bg-white/10 px-1 py-0.5 rounded font-mono">VITE_WHATSAPP_CONFIG_ID</code> in <code className="bg-white/10 px-1 py-0.5 rounded font-mono">apps/web/.env</code> (from Meta App Dashboard → WhatsApp → Embedded Signup) and restart the dev server.
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4">
                <button
                  id="whatsapp-connect-btn"
                  onClick={handleConnect}
                  disabled={connecting || !sdkReady || !metaAppId || !configId}
                  className="flex items-center gap-2.5 text-sm font-semibold px-6 py-3 rounded-xl bg-[#25D366] text-black hover:bg-[#25D366]/90 disabled:opacity-50 active:scale-95 transition-all shadow-sm"
                >
                  {connecting ? (
                    <><Loader2 size={16} className="animate-spin" /> Connecting…</>
                  ) : (
                    <><Plug size={16} /> Connect WhatsApp Business</>
                  )}
                </button>

                {connecting && (
                  <button
                    onClick={() => {
                      setConnecting(false);
                      setError("Connection cancelled. If a popup appeared, please close it before trying again.");
                    }}
                    className="text-xs font-medium px-4 py-2.5 rounded-xl border border-white/10 bg-white/5 text-white/50 hover:text-white hover:bg-white/10 transition-all"
                  >
                    Cancel
                  </button>
                )}

                {!sdkReady && !connecting && metaAppId && configId && (
                  <div className="flex items-center gap-2 text-xs text-white/30 bg-white/5 px-3 py-1.5 rounded-lg border border-white/5">
                    <Loader2 size={12} className="animate-spin" /> Loading Meta SDK…
                  </div>
                )}
              </div>
              ----------------------------------------------------------- */}
            </div>
          </div>
        )}


        {/* Error */}
        {error && (
          <div className="mt-6 flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 animate-in fade-in slide-in-from-top-2">
            <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center shrink-0">
              <AlertCircle size={16} className="text-red-400" />
            </div>
            <div className="pt-1">
              <p className="text-xs font-semibold text-red-400 mb-0.5">Connection Error</p>
              <p className="text-xs text-red-300/80 leading-relaxed">{error}</p>
            </div>
          </div>
        )}

        {/* Success toast */}
        {toast && (
          <div className="mt-6 flex items-center gap-3 p-4 rounded-xl bg-[var(--color-light-sea-green)]/10 border border-[var(--color-light-sea-green)]/20 animate-in fade-in slide-in-from-top-2">
            <div className="w-8 h-8 rounded-full bg-[var(--color-light-sea-green)]/20 flex items-center justify-center shrink-0">
              <CheckCircle2 size={16} className="text-[var(--color-light-sea-green)]" />
            </div>
            <p className="text-sm font-medium text-[var(--color-light-sea-green)]">{toast}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Branding Section ─────────────────────────────────────────────────────────
function BrandingSection({ canAccess }) {
  const [logoPreview, setLogoPreview] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [brandColor, setBrandColor] = useState("#6366f1");
  const [tagline, setTagline] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  // Load existing branding from institute data
  const subscription = useAuthStore((s) => s.subscription);
  const updateSubscription = useAuthStore((s) => s.updateSubscription);
  const institute = subscription?.institute;

  useEffect(() => {
    if (institute?.logoUrl) setLogoPreview(institute.logoUrl);
    if (institute?.brandColor) setBrandColor(institute.brandColor);
    if (institute?.tagline) setTagline(institute.tagline);
  }, [institute]);

  if (!canAccess) {
    return (
      <PremiumLock
        title="🎨 Custom Institute Branding"
        description="Upload your logo, set your brand color, and add a tagline to personalize your coaching center's dashboard and notifications."
      />
    );
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file (JPG, PNG, WEBP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Logo must be under 5MB.");
      return;
    }
    setError("");
    setLogoFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setLogoPreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogoPreview(null);
    setLogoFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSaved(false);

    try {
      const fd = new FormData();
      if (logoFile) fd.append("file", logoFile);
      fd.append("brandColor", brandColor);
      fd.append("tagline", tagline);

      const result = await updateBrandingAPI(fd);
      // Update local preview from server response
      if (result?.institute?.logoUrl) setLogoPreview(result.institute.logoUrl);
      if (result?.institute) {
        updateSubscription({
          ...subscription,
          institute: result.institute,
        });
      }
      setSaved(true);
      setLogoFile(null);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Save failed. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 overflow-hidden bg-white/[0.02] transition-colors hover:border-white/20">
      {/* Header */}
      <div className="px-6 py-5 border-b border-white/5 flex items-center gap-4 bg-white/[0.01]">
        <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
          <Palette size={22} className="text-white/70" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-white tracking-tight">Custom Branding</h2>
          <p className="text-xs text-white/50 mt-0.5">Personalize your coaching center's identity across the platform</p>
        </div>
      </div>

      {/* Body */}
      <div className="relative p-6 sm:p-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-8">
            {/* Logo uploader */}
            <div>
              <label className="block text-[11px] font-semibold text-white/50 uppercase tracking-wider mb-3">
                Institute Logo
              </label>
              <div className="flex flex-col sm:flex-row items-start gap-5">
                {/* Preview / placeholder */}
                <div
                  className={`relative w-24 h-24 rounded-2xl border-2 border-dashed flex items-center justify-center overflow-hidden shrink-0 cursor-pointer transition-all duration-300 group ${logoPreview ? "border-white/20 bg-white/5" : "border-white/10 hover:border-white/30 hover:bg-white/[0.02]"
                    }`}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  id="logo-upload-preview"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === "Enter" && fileInputRef.current?.click()}
                >
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-300 z-10">
                    <Upload size={20} className="text-white" />
                  </div>
                  {logoPreview ? (
                    <img src={logoPreview} alt="Institute logo" className="w-full h-full object-contain p-2" />
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 text-white/30">
                      <Upload size={20} className="group-hover:-translate-y-1 transition-transform" />
                      <span className="text-[10px] font-medium uppercase tracking-wider">Upload</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-3 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      id="logo-upload-btn"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-semibold px-4 py-2 rounded-xl border border-white/10 bg-white/[0.03] text-white/80 hover:bg-white/10 hover:text-white transition-all hover:scale-105 active:scale-95"
                    >
                      {logoPreview ? "Replace Logo" : "Upload Image"}
                    </button>
                    {logoPreview && (
                      <button
                        onClick={handleRemoveLogo}
                        className="text-xs font-semibold px-4 py-2 rounded-xl border border-white/10 bg-white/5 text-white/60 hover:bg-white/10 hover:text-white transition-all hover:scale-105 active:scale-95"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-white/40 leading-relaxed">
                    Supported: PNG, JPG, WEBP.<br />
                    Max size: 5MB. Rec: 256×256px square.
                  </p>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>
            </div>

            {/* Brand Color */}
            <div>
              <label htmlFor="brand-color-input" className="block text-[11px] font-semibold text-white/50 uppercase tracking-wider mb-3">
                Primary Brand Color
              </label>
              <div className="flex flex-wrap items-center gap-4">
                <div className="relative group/color">
                  <input
                    id="brand-color-input"
                    type="color"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  <div
                    className="w-12 h-12 rounded-xl border-2 border-white/20 shadow-lg transition-transform group-hover/color:scale-105"
                    style={{ backgroundColor: brandColor, boxShadow: `0 4px 20px ${brandColor}40` }}
                  />
                </div>

                <input
                  type="text"
                  value={brandColor}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^#[0-9A-Fa-f]{0,6}$/.test(val)) setBrandColor(val);
                  }}
                  maxLength={7}
                  className="w-28 px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-sm font-mono text-white focus:outline-none focus:border-white/30 focus:bg-white/[0.05] transition-all"
                  placeholder="#3ecf8e"
                />

                <div className="w-px h-8 bg-white/10 mx-1 hidden sm:block" />

                {/* Color swatches */}
                <div className="flex gap-2">
                  {["#3ecf8e", "#ffffff", "#a3a3a3", "#525252", "#262626", "#171717", "#0f0f13"].map((c) => (
                    <button
                      key={c}
                      onClick={() => setBrandColor(c)}
                      className={`w-7 h-7 rounded-full transition-all duration-300 hover:scale-110 active:scale-95 ${brandColor === c ? "ring-2 ring-white ring-offset-2 ring-offset-[#0F0F13] scale-110" : "ring-1 ring-white/10"
                        }`}
                      style={{ backgroundColor: c }}
                      title={c}
                      aria-label={`Select color ${c}`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Tagline */}
            <div>
              <label htmlFor="tagline-input" className="block text-[11px] font-semibold text-white/50 uppercase tracking-wider mb-3">
                Institute Tagline
              </label>
              <div className="relative">
                <input
                  id="tagline-input"
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  maxLength={255}
                  placeholder="e.g. Excellence in Education since 2010"
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.03] border border-white/10 text-sm text-white placeholder-white/20 focus:outline-none focus:border-white/30 focus:bg-white/[0.05] transition-all"
                />
                <span className={`absolute right-4 top-3 text-[10px] font-mono transition-colors ${tagline.length > 200 ? "text-[var(--color-warning)]" : "text-white/20"}`}>
                  {tagline.length}/255
                </span>
              </div>
            </div>
          </div>

          {/* Live preview column */}
          <div>
            <label className="block text-[11px] font-semibold text-white/50 uppercase tracking-wider mb-3">
              Live Preview
            </label>
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 flex items-center justify-center min-h-[200px]">
              {/* Fake dashboard header preview */}
              <div className="flex flex-col items-center justify-center text-center p-8 rounded-xl bg-[var(--color-surface-elevated)] border border-white/5 shadow-lg w-full max-w-[280px]">

                {logoPreview ? (
                  <div className="w-16 h-16 rounded-xl bg-white p-1 mb-4 shadow-xl ring-1 ring-white/10 overflow-hidden">
                    <img src={logoPreview} alt="preview" className="w-full h-full object-contain" />
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-xl flex items-center justify-center mb-4 shadow-xl ring-1 ring-white/10 transition-colors duration-500" style={{ backgroundColor: brandColor }}>
                    <span className="text-2xl font-bold text-white shadow-sm">L</span>
                  </div>
                )}

                <h3 className="text-lg font-bold text-white tracking-tight mb-1">
                  Institute Name
                </h3>

                <div
                  className="text-xs font-medium px-3 py-1 rounded-full bg-white/5 border border-white/10 transition-colors duration-500 mt-2"
                  style={{ color: brandColor }}
                >
                  {tagline || "Your tagline will appear here"}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-[var(--color-error)]/10 border border-[var(--color-error)]/20 animate-in fade-in slide-in-from-bottom-2">
            <div className="w-8 h-8 rounded-full bg-[var(--color-error)]/20 flex items-center justify-center shrink-0">
              <AlertCircle size={16} className="text-[var(--color-error)]" />
            </div>
            <div className="pt-1">
              <p className="text-xs font-semibold text-[var(--color-error)] mb-0.5">Save Error</p>
              <p className="text-xs text-[var(--color-error)]/80">{error}</p>
            </div>
          </div>
        )}

        {/* Save Footer */}
        <div className="pt-6 border-t border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-4 w-full md:w-auto">
            <button
              id="branding-save-btn"
              onClick={handleSave}
              disabled={saving}
              className="flex items-center justify-center gap-2 text-sm font-bold px-8 py-3.5 rounded-xl text-white transition-all hover:brightness-110 active:scale-95 disabled:opacity-50 w-full md:w-auto"
              style={{
                backgroundColor: brandColor,
              }}
            >
              {saving ? <><Loader2 size={16} className="animate-spin" /> Saving changes…</> : "Save Branding Configuration"}
            </button>
            {saved && (
              <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-light-sea-green)]/10 border border-[var(--color-light-sea-green)]/20 text-[var(--color-light-sea-green)] animate-in fade-in slide-in-from-left-2 shrink-0">
                <CheckCircle2 size={16} />
                <span className="text-sm font-medium">Successfully saved!</span>
              </div>
            )}
          </div>
          {/* )} */}
        </div>
      </div>
    </div>
  );
}

// ─── Main Integrations Page ───────────────────────────────────────────────────
export default function IntegrationsPage() {
  const subscription = useAuthStore((s) => s.subscription);
  const planName = subscription?.plan?.name || "free";
  const canAccess = isPlanAtLeast(planName, "pro");

  // META_APP_ID + CONFIG_ID exposed via Vite env (set in apps/web/.env)
  const metaAppId = import.meta.env.VITE_META_APP_ID || "";
  const configId  = import.meta.env.VITE_WHATSAPP_CONFIG_ID || "";

  return (
    <div className="max-w-4xl space-y-10 pb-12">
      {/* Page header */}
      <div>
        <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">Integrations & Branding</h1>
        <p className="text-sm text-white/50 max-w-2xl leading-relaxed">
          Supercharge your coaching center by connecting powerful third-party services and personalizing your student-facing identity.
          {!canAccess && (
            <span className="block mt-2 text-white/70 font-medium">
              ★ Premium integrations are available on Pro and Max plans.
            </span>
          )}
        </p>
      </div>

      {/* Plan notice for non-Pro */}
      {!canAccess && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-[var(--color-surface-elevated)] border border-white/10">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center shrink-0 border border-white/10">
              <Lock size={20} className="text-white/70" />
            </div>
            <div className="pt-0.5">
              <h3 className="text-base font-semibold text-white mb-1">Upgrade to Unlock Features</h3>
              <p className="text-sm text-white/50 leading-relaxed max-w-md">
                You are currently on the <span className="text-white/80 font-semibold capitalize">{planName}</span> plan.
                Upgrade to Pro or Max to unlock custom WhatsApp notifications and institute logo branding.
              </p>
            </div>
          </div>
          <Link
            to="/pricing"
            className="shrink-0 flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white text-black font-semibold text-sm transition-all hover:bg-white/90 hover:scale-105 active:scale-95 shadow-[0_4px_15px_rgba(255,255,255,0.1)]"
          >
            View Plans <ArrowUpRight size={16} />
          </Link>
        </div>
      )}

      <div className="space-y-12 relative z-10">
        {/* WhatsApp Business */}
        <section>
          <div className="flex items-center gap-4 mb-6">
            <div className="h-px bg-gradient-to-r from-transparent to-white/10 flex-1" />
            <h2 className="text-xs font-bold text-white/40 uppercase tracking-widest px-2">
              Messaging & Notifications
            </h2>
            <div className="h-px bg-gradient-to-r from-white/10 to-transparent flex-1" />
          </div>
          <WhatsAppSection canAccess={canAccess} metaAppId={metaAppId} configId={configId} />
        </section>

        {/* Custom Branding */}
        <section>
          <div className="flex items-center gap-4 mb-6">
            <div className="h-px bg-gradient-to-r from-transparent to-white/10 flex-1" />
            <h2 className="text-xs font-bold text-white/40 uppercase tracking-widest px-2">
              Identity & Appearance
            </h2>
            <div className="h-px bg-gradient-to-r from-white/10 to-transparent flex-1" />
          </div>
          <BrandingSection canAccess={canAccess} />
        </section>
      </div>
    </div>
  );
}
