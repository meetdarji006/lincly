import { useState } from "react";
import { createPortal } from "react-dom";
import { X, Lock, KeyRound } from "lucide-react";
import { useChangePasswordMutation } from "@/hooks/useAuth";
import { changePasswordSchema } from "@lincly/shared";

export function ChangePasswordModal({ isOpen, onClose }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  const { mutate, isPending } = useChangePasswordMutation();

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    const result = changePasswordSchema.safeParse({ currentPassword, newPassword });
    if (!result.success) {
      setError(result.error.errors[0]?.message || "Invalid password format");
      return;
    }

    mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          setCurrentPassword("");
          setNewPassword("");
          setConfirmPassword("");
          onClose();
        },
      }
    );
  };

  return createPortal(
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-[100] p-4">
      <div className="bg-surface-elevated border border-border rounded-[var(--radius-lg)] w-full max-w-sm animate-scale-in flex flex-col shadow-2xl relative overflow-hidden">
        {/* Decorative Top Gradient */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-accent-400 to-accent-600" />
        
        <div className="flex justify-between items-center p-5 border-b border-border/50 bg-surface/50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-accent-500/10 flex items-center justify-center border border-accent-500/20">
              <KeyRound size={16} className="text-accent-400" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-text-primary tracking-tight">Change Password</h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-text-muted hover:text-text-primary hover:bg-surface-hover rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-medium">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-medium text-text-secondary pl-1">Current Password</label>
            <div className="relative">
              <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                required
                className="w-full pl-9 pr-3 py-2.5 bg-surface-input border border-border rounded-lg text-sm text-text-primary placeholder:text-text-muted/50 focus:border-accent-400 outline-none transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-text-secondary pl-1">New Password</label>
            <div className="relative">
              <KeyRound size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 8 characters, 1 number, 1 uppercase"
                required
                className="w-full pl-9 pr-3 py-2.5 bg-surface-input border border-border rounded-lg text-sm text-text-primary placeholder:text-text-muted/50 focus:border-accent-400 outline-none transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-text-secondary pl-1">Confirm New Password</label>
            <div className="relative">
              <KeyRound size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                required
                className="w-full pl-9 pr-3 py-2.5 bg-surface-input border border-border rounded-lg text-sm text-text-primary placeholder:text-text-muted/50 focus:border-accent-400 outline-none transition-colors"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isPending || !currentPassword || !newPassword || !confirmPassword}
              className="w-full h-10 bg-accent-500 hover:bg-accent-600 text-white text-sm font-semibold rounded-lg transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isPending ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
