import "server-only";
import { redirect } from "next/navigation";
import { sessionClient } from "./supabase/clients";

export const isAdminEmail = (email: string | undefined) => {
  const admin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return Boolean(admin && email && email.toLowerCase() === admin);
};

/** Sends anyone who isn't the logged-in shop owner to the login page. */
export async function requireAdmin() {
  const supabase = await sessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) redirect("/admin/login");
  return user;
}
