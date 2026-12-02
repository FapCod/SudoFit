import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedServerEnv: ServerEnv | null = null;

/**
 * Obtiene variables privadas exclusivas de servidor.
 * Lanza error generico sin imprimir valores secretos.
 */
export function getServerEnv(): ServerEnv {
  if (cachedServerEnv) {
    return cachedServerEnv;
  }

  const parsed = serverEnvSchema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });

  if (!parsed.success) {
    throw new Error(
      "Variable privada de servidor no configurada correctamente.",
    );
  }

  cachedServerEnv = parsed.data;
  return cachedServerEnv;
}

export function isProductionEnvironment(): boolean {
  return process.env.NODE_ENV === "production";
}
