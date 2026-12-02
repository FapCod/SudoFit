import { createBrowserClient } from "@supabase/ssr";
import { getPublicEnv } from "@/lib/env.public";
import type { Database } from "@/types/database";

/**
 * Cliente Supabase tipado para Client Components.
 * Utiliza exclusivamente la llave anonima publica protegida por RLS.
 */
export function createSupabaseBrowserClient() {
  const env = getPublicEnv();
  return createBrowserClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
