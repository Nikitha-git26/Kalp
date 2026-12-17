import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;

export const supabaseConfigured = Boolean(url && publishableKey);

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

/** Read-only access to the public catalogue (respects row level security). */
export function publicClient() {
  if (!url || !publishableKey) throw new Error("Supabase is not configured. Check .env.local.");
  return createClient(url, publishableKey, noSession);
}

/** Full access for trusted server code: orders, payments and admin changes. Never send to the browser. */
export function secretClient() {
  if (!url || !secretKey) throw new Error("SUPABASE_SECRET_KEY is missing. Check .env.local.");
  return createClient(url, secretKey, noSession);
}

/** Reads the logged-in admin's session from cookies. */
export async function sessionClient() {
  // Read cookies first so Next.js knows this always runs at request time.
  const cookieStore = await cookies();
  if (!url || !publishableKey) throw new Error("Supabase is not configured. Check .env.local.");
  return createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component, where cookies are read-only. proxy.ts refreshes them instead.
        }
      },
    },
  });
}
