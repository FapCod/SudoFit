import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { getPublicEnv } from "@/lib/env.public";
import type { Database } from "@/types/database";

/**
 * Crea un cliente Supabase por peticion usando cookies HTTP-only de Next.js.
 * Mantiene la identidad del usuario (auth.uid()) para aplicar RLS estricto.
 */
export async function createSupabaseServerClient() {
  const env = getPublicEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // En Server Components de solo lectura Next impide mutar cookies;
            // src/proxy.ts refresca las cookies antes de renderizar.
          }
        },
      },
    },
  );
}
