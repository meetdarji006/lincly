import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

export default function CustomSelect({ 
  value, 
  onChange, 
  options = [], 
  placeholder = "Select...", 
  name,
  className = "" 
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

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

  return (
    <div className={`relative w-full text-sm ${className}`} ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2.5 bg-white/[0.02] border border-white/8 rounded-lg outline-none focus:border-white/20 transition-all flex items-center justify-between text-left"
      >
        <span className={selectedOption ? "text-white" : "text-white/30 truncate"}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={14} className={`text-white/30 transition-transform duration-200 shrink-0 ml-2 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1.5 py-1.5 bg-[#0d0d0d] border border-white/10 rounded-lg shadow-2xl shadow-black overflow-hidden animate-fade-in-up origin-top">
          <ul className="max-h-60 overflow-y-auto custom-scrollbar">
            {options.map((option) => (
              <li
                key={option.value}
                onClick={() => {
                  if (onChange) {
                    onChange({ target: { name, value: option.value } });
                  }
                  setIsOpen(false);
                }}
                className={`px-3 py-2.5 cursor-pointer flex items-center justify-between transition-colors ${
                  String(value) === String(option.value) 
                    ? "bg-white/10 text-white font-medium" 
                    : "text-white/60 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="truncate">{option.label}</span>
                {String(value) === String(option.value) && <Check size={14} className="text-white shrink-0 ml-2" />}
              </li>
            ))}
            {options.length === 0 && (
              <li className="px-3 py-4 text-white/30 text-center text-xs">No options available</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
