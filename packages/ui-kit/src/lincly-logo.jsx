export default function LinclyLogo({ size = 48, className = "", withText = true }) {
  const iconSize = Math.min(size, 56);

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Translucent Glassmorphic Container - Square with little border radius */}
      <div
        className="relative flex items-center justify-center rounded-[6px] bg-white/[0.04] border border-white/10 shadow-[0_2px_8px_rgba(0,0,0,0.4)] backdrop-blur-sm"
        style={{ width: iconSize, height: iconSize, flexShrink: 0 }}
      >
        <svg
          width={iconSize * 0.52}
          height={iconSize * 0.52}
          viewBox="0 0 24 24"
          fill="none"
          stroke="white"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="relative z-10 opacity-95"
        >
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </svg>
      </div>

      {withText && (
        <h2
          className="text-white capitalize font-semibold tracking-tight"
          style={{ fontSize: Math.max(16, iconSize * 0.55) }}
        >
          Lincly
        </h2>
      )}
    </div>
  );
}
