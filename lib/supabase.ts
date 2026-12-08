import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Server-side Supabase client. Every request carries the x-app-key header required by RLS. */
export function getDb(): SupabaseClient {
  if (client) return client;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_KEY;
  const appKey = process.env.SUPABASE_APP_KEY;
  const missing = [
    !url && "SUPABASE_URL",
    !key && "SUPABASE_KEY",
    !appKey && "SUPABASE_APP_KEY",
  ].filter(Boolean);
  if (missing.length > 0) {
    throw new Error(
      `Missing environment variable(s): ${missing.join(", ")}. Set them in .env.local (or your hosting provider's env settings).`
    );
  }

  client = createClient(url!, key!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { "x-app-key": appKey! } },
  });
  return client;
}
