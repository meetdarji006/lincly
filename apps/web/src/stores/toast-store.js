import { create } from "zustand";

let toastId = 0;
const EXIT_ANIMATION_MS = 350;

export const useToastStore = create((set, get) => ({
  toasts: [],

  addToast: ({ message, type = "success", duration = 4000 }) => {
    const id = ++toastId;
    set((state) => ({
      toasts: [...state.toasts, { id, message, type, duration, leaving: false }],
    }));

    // Start exit animation after duration, then remove
    setTimeout(() => {
      get().dismissToast(id);
    }, duration);

    return id;
  },

  // Trigger exit animation, then remove from DOM after it completes
  dismissToast: (id) => {
    set((state) => ({
      toasts: state.toasts.map((t) =>
        t.id === id ? { ...t, leaving: true } : t
      ),
    }));

    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, EXIT_ANIMATION_MS);
  },

  removeToast: (id) => {
    // Alias for dismissToast (used by close button)
    get().dismissToast(id);
  },
}));

// Convenience helper for use outside React components
export const toast = {
  success: (message, duration) =>
    useToastStore.getState().addToast({ message, type: "success", duration }),
  error: (message, duration) =>
    useToastStore.getState().addToast({ message, type: "error", duration }),
  info: (message, duration) =>
    useToastStore.getState().addToast({ message, type: "info", duration }),
  warning: (message, duration) =>
    useToastStore.getState().addToast({ message, type: "warning", duration }),
};
