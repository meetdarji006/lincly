import React from "react";

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center border border-dashed border-white/10 rounded-2xl bg-white/[0.01] animate-fade-in">
      <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mb-5 border border-white/5 shadow-inner">
        {Icon && <Icon className="w-6 h-6 text-white/30" strokeWidth={1.8} />}
      </div>
      <h3 className="text-base font-semibold text-white mb-2 tracking-tight">
        {title}
      </h3>
      {description && (
        <p className="text-sm text-white/40 max-w-sm mb-6 leading-relaxed">
          {description}
        </p>
      )}
      {action && (
        <div className="flex justify-center">
          {action}
        </div>
      )}
    </div>
  );
}

export default EmptyState;
