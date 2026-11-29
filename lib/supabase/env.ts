export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** False until the user fills in .env.local — the app then runs in preview mode. */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);
