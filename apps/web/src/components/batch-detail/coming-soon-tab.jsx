export function ComingSoonTab({ icon, title, description }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 sm:py-20 text-center px-4">
      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-surface-elevated border border-border flex items-center justify-center text-text-muted mb-5 sm:mb-6">
        {icon}
      </div>
      <h2 className="text-lg sm:text-xl font-semibold text-text-primary mb-2">{title}</h2>
      <p className="text-xs sm:text-sm text-text-muted max-w-sm leading-relaxed mb-4">{description}</p>
      <span className="px-3 py-1 bg-accent-400/10 text-accent-400 text-xs font-semibold rounded-full border border-accent-400/20">
        COMING SOON
      </span>
    </div>
  );
}
