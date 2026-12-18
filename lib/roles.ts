import type { User } from "@supabase/supabase-js";

// The role must come from app_metadata: users can edit their own user_metadata.
export function hasAdminRole(user: User | null | undefined) {
  return user?.app_metadata?.role === "admin";
}
