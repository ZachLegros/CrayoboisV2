import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { hasAdminRole } from "./roles";
import { createClient } from "./supabase/server";

export async function isAdmin() {
  // getUser() validates the session with Supabase, getSession() only reads cookies
  const { data } = await createClient(cookies()).auth.getUser();
  return hasAdminRole(data.user);
}

// For admin pages that query the database while rendering
export async function requireAdmin() {
  if (!(await isAdmin())) notFound();
}
