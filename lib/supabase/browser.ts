"use client";

import { createBrowserClient } from "@supabase/ssr";

/** Used by the admin login form and photo uploads in the browser. */
export const browserClient = () =>
  createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
