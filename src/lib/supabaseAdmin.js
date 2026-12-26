import { createClient } from "@supabase/supabase-js";

/**
 * Client that carries the signed-in admin's session. It is separate from the
 * public client because the orders, messages and reviews policies are written
 * for the anonymous role and would reject a signed-in user.
 */
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key",
  {
    auth: {
      storageKey: "raahe-admin-auth",
      storage: typeof window === "undefined" ? undefined : window.sessionStorage,
      persistSession: typeof window !== "undefined",
      autoRefreshToken: typeof window !== "undefined",
      detectSessionInUrl: false,
    },
  }
);
