import { z } from "zod";

const DEFAULT_ASSETS_CDN_BASE =
  "https://cdn.jsdelivr.net/gh/FapCod/sudofit-assets@main";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20),
  NEXT_PUBLIC_SUDOFIT_ASSETS_CDN_BASE: z
    .url()
    .default(DEFAULT_ASSETS_CDN_BASE),
  NEXT_PUBLIC_APP_URL: z.url().optional(),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

let cachedPublicEnv: PublicEnv | null = null;

/**
 * Obtiene y valida variables publicas seguras para navegador y servidor.
 * Nunca expone claves de servicio ni credenciales privadas.
 */
export function getPublicEnv(): PublicEnv {
  if (cachedPublicEnv) {
    return cachedPublicEnv;
  }

  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SUDOFIT_ASSETS_CDN_BASE:
      process.env.NEXT_PUBLIC_SUDOFIT_ASSETS_CDN_BASE || DEFAULT_ASSETS_CDN_BASE,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || undefined,
  });

  if (!parsed.success) {
    throw new Error(
      "Configuracion publica de Supabase incompleta o invalida en variables de entorno.",
    );
  }

  cachedPublicEnv = parsed.data;
  return cachedPublicEnv;
}

export function getAssetsCdnBase(): string {
  const raw =
    process.env.NEXT_PUBLIC_SUDOFIT_ASSETS_CDN_BASE || DEFAULT_ASSETS_CDN_BASE;
  return raw.replace(/\/+$/, "");
}
