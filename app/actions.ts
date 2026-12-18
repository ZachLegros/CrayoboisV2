"use server";

import { getSessionUser, isAdminUser } from "@/lib/auth";

export type CurrentUser = { id: string; email: string; isAdmin: boolean };

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const user = await getSessionUser();
  if (!user) return null;
  return { id: user.id, email: user.email, isAdmin: isAdminUser(user) };
}
