import React from "react";
import { Search, X } from "lucide-react";

export function FilterBar({ children, className = "" }) {
  return (
    <div className={`grid grid-cols-2 sm:flex sm:flex-wrap items-end gap-3 pb-4 ${className}`}>
      {children}
    </div>
  );
}

FilterBar.Search = function FilterBarSearch({
  label = "Search",
  placeholder = "Search...",
  value,
  onChange,
  className = "",
  ...props
}) {
  return (
    <div className={`col-span-2 sm:flex-1 min-w-[200px] flex flex-col gap-1.5 ${className}`}>
      {label && (
        <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest pl-1">
          {label}
        </span>
      )}
      <div className="relative">
        <Search
          size={15}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none"
        />
        <input
          type="text"
          value={value || ""}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full h-10 bg-white/[0.02] border border-white/5 rounded-lg pl-9 pr-3 text-sm text-white placeholder-white/25 focus:border-accent-400 focus:bg-white/[0.04] transition-all outline-none"
          {...props}
        />
      </div>
    </div>
  );
};

FilterBar.Select = function FilterBarSelect({
  label,
  value,
  onChange,
  options = [],
  className = "",
  placeholder = "Select...",
  ...props
}) {
  return (
    <div className={`flex flex-col gap-1.5 min-w-[120px] w-full sm:w-auto ${className}`}>
      {label && (
        <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest pl-1">
          {label}
        </span>
      )}
      <select
        value={value || ""}
        onChange={onChange}
        className="w-full h-10 bg-white/[0.02] border border-white/5 rounded-lg px-3 text-sm text-white/80 focus:border-accent-400 focus:bg-white/[0.04] transition-all outline-none cursor-pointer [&>option]:bg-black-2 [&>option]:text-white"
        {...props}
      >
        {placeholder && (
          <option value="" disabled={props.required}>
            {placeholder}
          </option>
        )}
        {options.map((opt) => {
          const isObj = typeof opt === "object";
          const val = isObj ? opt.value : opt;
          const labelText = isObj ? opt.label : opt;
          return (
            <option key={val} value={val}>
              {labelText}
            </option>
          );
        })}
      </select>
    </div>
  );
};

FilterBar.Clear = function FilterBarClear({ onClick, label = "Clear Filters", className = "" }) {
  return (
    <button
      onClick={onClick}
      className={`col-span-2 sm:col-span-1 h-10 px-4 flex items-center justify-center gap-1.5 text-xs font-semibold text-accent-400 hover:text-accent-300 bg-accent-400/5 hover:bg-accent-400/10 border border-accent-400/10 rounded-lg transition-all cursor-pointer ${className}`}
    >
      <X size={13} />
      <span>{label}</span>
    </button>
  );
};

export default FilterBar;
