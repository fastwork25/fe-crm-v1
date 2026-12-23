import { create } from "zustand";
import { persist } from "zustand/middleware";
import Cookies from "js-cookie";
import api from "./api";
import { User, AuthResponse } from "@/types";

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  fetchMe: () => Promise<void>;
  hasPermission: (...permissions: string[]) => boolean;
  hasRole: (...roles: string[]) => boolean;
}

const isProd = process.env.NODE_ENV === "production";

/** Secure cookie options */
const cookieOptions = {
  expires: 1, // 1 day (shorter is better)
  sameSite: "strict" as const,
  secure: isProd, // only send over HTTPS in production
  path: "/",
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isLoading: false,
      isAuthenticated: false,

      login: async (email: string, password: string) => {
        set({ isLoading: true });
        try {
          const res = await api.post<AuthResponse>("/api/auth/login", {
            email,
            password,
          });

          const { user, access_token } = res.data.data;

          // Only store token in cookie (never in localStorage)
          Cookies.set("access_token", access_token, cookieOptions);

          set({
            user,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error: any) {
          set({ isLoading: false });
          throw new Error(
            error.response?.data?.message || "Login gagal"
          );
        }
      },

      logout: async () => {
        // Harus sebelum cookie dihapus, supaya token ikut terkirim
        await api.post("/api/auth/logout").catch(() => {});

        Cookies.remove("access_token", { path: "/" });
        // Clear any leftover sensitive data
        if (typeof window !== "undefined") {
          localStorage.removeItem("crm-auth-storage");
        }
        set({
          user: null,
          isAuthenticated: false,
        });
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
      },

      fetchMe: async () => {
        const token = Cookies.get("access_token");
        if (!token) {
          set({ user: null, isAuthenticated: false });
          return;
        }

        try {
          const res = await api.get("/api/auth/me");
          set({
            user: res.data.data,
            isAuthenticated: true,
          });
        } catch {
          // 401 sudah ditangani interceptor di api.ts. Error lain (server mati,
          // jaringan putus) tidak boleh membuat user ter-logout.
        }
      },

      hasPermission: (...permissions: string[]) => {
        const user = get().user;
        if (!user) return false;
        if (user.permissions.includes("*")) return true;
        return permissions.some((p) => user.permissions.includes(p));
      },

      hasRole: (...roles: string[]) => {
        const user = get().user;
        if (!user) return false;
        return roles.some((r) => user.roles.includes(r));
      },
    }),
    {
      name: "crm-auth-storage",
      // CRITICAL: never persist token. Only non-sensitive UI state.
      partialize: (state) => ({
        user: state.user
          ? {
              id: state.user.id,
              email: state.user.email,
              full_name: state.user.full_name,
              avatar_url: state.user.avatar_url,
              roles: state.user.roles,
              permissions: state.user.permissions,
            }
          : null,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
