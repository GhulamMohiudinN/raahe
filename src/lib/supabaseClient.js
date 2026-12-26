import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // This only warns during development so the app doesn't crash before
  // the developer has added their .env.local credentials.
  // eslint-disable-next-line no-console
  console.warn(
    "Supabase credentials are missing. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local"
  );
}

export const supabase = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseAnonKey || "placeholder-anon-key",
  {
    global: {
      // Next.js caches server-side GET requests indefinitely by default, which
      // would hide product changes made in the admin dashboard.
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
    },
  }
);
