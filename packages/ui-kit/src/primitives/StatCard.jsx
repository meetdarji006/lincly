import React from "react";
import { ArrowUpRight } from "lucide-react";
import Skeleton from "./Skeleton.jsx";

export function StatCard({
  icon: Icon,
  label,
  value,
  delta,
  deltaType = "success", // success, warning, error, info
  href,
  onClick,
  isLoading = false,
  compact = false,
  className = "",
}) {
  if (isLoading) {
    return <Skeleton.Card height={compact ? 108 : 148} className={className} />;
  }

  const isClickable = !!(href || onClick);
  const Tag = href ? "a" : onClick ? "button" : "div";
  const tagProps = href ? { href } : onClick ? { onClick, type: "button" } : {};

  const deltaColors = {
    success: "text-emerald-400 bg-emerald-400/5 border-emerald-400/10",
    warning: "text-amber-400 bg-amber-400/5 border-amber-400/10",
    error: "text-red-400 bg-red-400/5 border-red-400/10",
    info: "text-blue-400 bg-blue-400/5 border-blue-400/10",
  };

  const deltaColor = deltaColors[deltaType] || deltaColors.success;

  const paddingClass = compact ? "p-4 sm:p-5" : "p-6";
  const valueSizeClass = compact ? "text-xl sm:text-2xl font-bold" : "text-3xl font-semibold";
  const gapClass = (Icon || isClickable) ? (compact ? "mt-3" : "mt-4") : "mt-0";

  return (
    <Tag
      {...tagProps}
      className={`relative flex flex-col justify-between bg-black-2 border border-white/5 rounded-xl shadow-card hover:border-white/10 hover:shadow-card-hover transition-all duration-300 group text-left ${
        isClickable ? "cursor-pointer" : ""
      } ${paddingClass} ${className}`}
    >
      {(Icon || isClickable) && (
        <div className="flex items-start justify-between">
          {Icon && (
            <div className={`rounded-lg bg-white/5 flex items-center justify-center border border-white/5 text-white/80 group-hover:text-accent-400 transition-colors ${compact ? "w-8 h-8" : "w-10 h-10"}`}>
              <Icon size={compact ? 15 : 18} strokeWidth={1.8} />
            </div>
          )}
          {isClickable && (
            <ArrowUpRight
              size={compact ? 14 : 16}
              className="text-white/20 group-hover:text-accent-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200"
            />
          )}
        </div>
      )}

      <div className={gapClass}>
        <span className="text-[10px] font-bold text-white/35 uppercase tracking-widest">
          {label}
        </span>
        <div className={`text-white tracking-tight mt-1 ${valueSizeClass}`}>
          {value}
        </div>
      </div>

      {delta && (
        <div className={`pt-3 border-t border-white/5 flex items-center ${compact ? "mt-3" : "mt-4"}`}>
          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${deltaColor}`}>
            {delta}
          </span>
        </div>
      )}
    </Tag>
  );
}

export default StatCard;
