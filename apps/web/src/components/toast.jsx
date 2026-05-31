import { useToastStore } from "@/stores/toast-store";
import { CheckCircle, XCircle, Info, AlertTriangle, X } from "lucide-react";

const iconMap = {
  success: CheckCircle,
  error: XCircle,
  info: Info,
  warning: AlertTriangle,
};

const colorMap = {
  success: {
    border: "rgba(62, 207, 142, 0.25)",
    bg: "rgba(62, 207, 142, 0.08)",
    icon: "#3ecf8e",
  },
  error: {
    border: "rgba(239, 68, 68, 0.25)",
    bg: "rgba(239, 68, 68, 0.08)",
    icon: "#ef4444",
  },
  info: {
    border: "rgba(96, 165, 250, 0.25)",
    bg: "rgba(96, 165, 250, 0.08)",
    icon: "#60a5fa",
  },
  warning: {
    border: "rgba(255, 148, 102, 0.25)",
    bg: "rgba(255, 148, 102, 0.08)",
    icon: "#ff9466",
  },
};

function ToastItem({ toast }) {
  const removeToast = useToastStore((s) => s.removeToast);
  const Icon = iconMap[toast.type] || CheckCircle;
  const colors = colorMap[toast.type] || colorMap.success;

  return (
    <div
      className={`toast-item ${toast.leaving ? "toast-leaving" : ""}`}
      style={{
        borderColor: colors.border,
        background: colors.bg,
      }}
    >
      <Icon size={18} style={{ color: colors.icon, flexShrink: 0 }} />
      <span className="toast-message">{toast.message}</span>
      <button
        className="toast-close"
        onClick={() => removeToast(toast.id)}
        aria-label="Dismiss"
      >
        <X size={14} />
      </button>
    </div>
  );
}

export default function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);

  if (toasts.length === 0) return null;

  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}
