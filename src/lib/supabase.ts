import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Anonymous (read-only) client, safe for the dashboard pages that fetch latest data.
export function browserClient(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

// Service-role client, server-only, used by the ingestion routes.
// NEVER import this from a "use client" file.
export function serviceClient(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
