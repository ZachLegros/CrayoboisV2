import { createClient } from "@supabase/supabase-js";

// Server only: the service role key bypasses row level security and storage policies.
// Check isAdmin() before using this client.
export const createServiceRoleClient = () =>
  createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.SERVICE_ROLE_KEY as string,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
