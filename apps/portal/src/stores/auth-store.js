import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Separate storage key from @lincly/web so both apps can be open without clobbering session metadata. */
export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isExpired: false,
      login: (userData) => set({ user: userData, isAuthenticated: true, isExpired: false }),
      logout: () => set({ user: null, isAuthenticated: false, isExpired: false }),
      updateUser: (data) => set((state) => ({ user: { ...state.user, ...data } })),
      setExpired: (expired) => set({ isExpired: expired }),
    }),
    {
      name: "portal-auth-storage",
      storage: {
        getItem: (name) => {
          const value = localStorage.getItem(name);
          return value ? JSON.parse(value) : null;
        },
        setItem: (name, value) => localStorage.setItem(name, JSON.stringify(value)),
        removeItem: (name) => localStorage.removeItem(name),
      },
    }
  )
);
