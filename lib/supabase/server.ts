import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL, isSupabaseConfigured } from "./env";

export async function createClient() {
  // Supabase checks session expiry against the clock, so this is always per-request work.
  await connection();
  const cookieStore = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(toSet) {
        try {
          toSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component — the proxy refreshes the session instead.
        }
      },
    },
  });
}

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
};

/** Returns the signed-in user, a preview user when Supabase isn't set up, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  if (!isSupabaseConfigured) {
    return { id: "preview", name: "Preview", email: "preview mode", avatarUrl: null };
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const u = data.user;
  if (!u) return null;
  return {
    id: u.id,
    name: (u.user_metadata.full_name as string) ?? u.email ?? "You",
    email: u.email ?? "",
    avatarUrl: (u.user_metadata.avatar_url as string) ?? null,
  };
}
