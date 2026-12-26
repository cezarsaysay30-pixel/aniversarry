import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

export function isBrowserSupabaseConfigured(): boolean {
  return Boolean(
    import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
  );
}

/**
 * Browser Supabase client using public anon key — used exclusively for
 * /admin email/password login via Supabase Auth. Never exposes service-role keys.
 */
export function getBrowserSupabase(): SupabaseClient | null {
  if (!isBrowserSupabaseConfigured()) return null;
  if (client) return client;
  client = createClient(
    import.meta.env.VITE_SUPABASE_URL as string,
    import.meta.env.VITE_SUPABASE_ANON_KEY as string
  );
  return client;
}
