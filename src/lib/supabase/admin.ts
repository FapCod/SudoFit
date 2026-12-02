import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env.public";
import { getServerEnv } from "@/lib/env.server";
import type { Database } from "@/types/database";

/**
 * Cliente administrativo de servidor (omite RLS).
 * Usar UNICAMENTE para tareas administrativas verificadas fuera de rutas de usuario
 * y nunca exportar hacia componentes cliente.
 */
export function createSupabaseAdminClient() {
  const publicEnv = getPublicEnv();
  const serverEnv = getServerEnv();

  return createClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    serverEnv.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    },
  );
}
