import { useState, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";

export default function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = "Select an option",
  disabled = false,
  className = "",
  label = "",
  variant = "default", // "default" or "sm"
  leftIcon = null,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find((opt) => String(opt.value) === String(value));

  const handleSelect = (val) => {
    if (disabled) return;
    onChange(val);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {label && (
        <span className="block text-xs font-semibold tracking-wide text-white/50 uppercase mb-1.5">
          {label}
        </span>
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full flex justify-between items-center bg-white/[0.02] border border-white/8 hover:bg-white/[0.035] hover:border-white/12 focus:border-white/20 text-white transition-all shadow-inner disabled:opacity-50 cursor-pointer text-left outline-none ${
          variant === "sm" ? "px-3 py-1.5 rounded-lg text-xs" : "px-4 py-3 rounded-xl text-sm"
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {leftIcon && <span className="text-white/30 shrink-0">{leftIcon}</span>}
          <span className={selectedOption ? "text-white truncate" : "text-white/30 truncate"}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown
          className={`text-white/30 transition-transform duration-200 shrink-0 ml-2 ${
            variant === "sm" ? "w-3.5 h-3.5" : "w-4 h-4"
          } ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && !disabled && (
        <div className="absolute z-[100] mt-2 w-full bg-[#0c0c0c]/90 backdrop-blur-xl border border-white/8 rounded-xl shadow-2xl p-1.5 space-y-1 max-h-60 overflow-y-auto custom-scrollbar">
          {options.length === 0 ? (
            <div className="px-3 py-2 text-sm text-white/30 text-center">No options available</div>
          ) : (
            options.map((opt) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <div
                  key={opt.value}
                  onClick={() => handleSelect(opt.value)}
                  className={`px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                    variant === "sm" ? "text-xs py-1.5" : "text-sm py-2.5"
                  } ${
                    isSelected
                      ? "bg-white/5 text-white border border-white/5 font-semibold"
                      : "text-white/60 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {opt.label}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

