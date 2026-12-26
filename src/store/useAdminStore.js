"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const ADMIN_EMAIL = "raahefragrances@gmail.com";
const ADMIN_PASSWORD = "raahe@123";

export const useAdminStore = create(
  persist(
    (set) => ({
      isAuthenticated: false,

      // A Supabase admin account can manage products. The built-in login still
      // opens the dashboard, but products are read-only with it.
      login: async (email, password) => {
        const { error } = await supabaseAdmin.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        const success =
          !error ||
          (email.trim().toLowerCase() === ADMIN_EMAIL &&
            password === ADMIN_PASSWORD);
        if (success) {
          set({ isAuthenticated: true });
        }
        return success;
      },

      logout: () => {
        supabaseAdmin.auth.signOut({ scope: "local" });
        set({ isAuthenticated: false });
      },
    }),
    {
      name: "raahe-admin-session",
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);
